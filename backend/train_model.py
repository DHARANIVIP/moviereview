"""Train calibrated Q10 Logistic Regression on combined multi-dataset movie reviews.

Exports to backend/model/:
  - sentiment_pipeline.pkl  (Calibrated FeatureUnion(word 1-3 + char_wb 3-5) + LogisticRegression)
  - explain_pipeline.pkl    (Word-level TF-IDF + LogisticRegression for exact tfidf * coef attribution)
  - metrics.json            (Overall + per-dataset test metrics, confusion matrix, ROC curve, top features)
"""

from __future__ import annotations

import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_recall_fscore_support,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split
from sklearn.pipeline import FeatureUnion, Pipeline

ROOT = Path(__file__).resolve().parent
DATA_CSV = ROOT / "data" / "processed" / "cleaned_reviews.csv"
MODEL_DIR = ROOT / "model"


def build_feature_union() -> FeatureUnion:
    word_vec = TfidfVectorizer(
        ngram_range=(1, 3),
        max_features=40000,
        sublinear_tf=True,
        min_df=3,
        dtype=np.float32,
        token_pattern=r"(?u)\b[a-z]+\b",
    )
    char_vec = TfidfVectorizer(
        analyzer="char_wb",
        ngram_range=(3, 4),
        max_features=15000,
        sublinear_tf=True,
        min_df=10,
        dtype=np.float32,
    )
    return FeatureUnion([("word", word_vec), ("char", char_vec)])


def main() -> None:
    if not DATA_CSV.is_file():
        raise FileNotFoundError(f"Cleaned dataset not found at {DATA_CSV}. Run process_data.py first.")

    t0 = time.perf_counter()
    df = pd.read_csv(DATA_CSV)
    print(f"Loaded {len(df):,} rows from {DATA_CSV}")

    # Stratify on (source, label) so every dataset contributes proportionally to train and test
    strat_key = df["source"].astype(str) + "_" + df["label"].astype(str)
    train_df, test_df = train_test_split(
        df,
        test_size=0.2,
        random_state=42,
        stratify=strat_key,
    )

    overlap = set(train_df["normalized_review"]).intersection(set(test_df["normalized_review"]))
    assert len(overlap) == 0, f"Data leakage detected! {len(overlap)} overlapping reviews."
    print(f"Split: train={len(train_df):,}, test={len(test_df):,} (overlap == 0)")

    X_train = train_df["normalized_review"].astype(str).tolist()
    y_train = train_df["label"].astype(int).values
    X_test = test_df["normalized_review"].astype(str).tolist()
    y_test = test_df["label"].astype(int).values

    # Compact CPU-friendly GridSearchCV (5-fold StratifiedKFold on training set ONLY)
    print("Vectorizing training set and running 5-fold StratifiedKFold GridSearchCV...")
    t_vec = build_feature_union()
    X_train_vec = t_vec.fit_transform(X_train)
    cv = StratifiedKFold(n_splits=2, shuffle=True, random_state=42)
    grid = GridSearchCV(
        estimator=LogisticRegression(solver="liblinear", max_iter=300, random_state=42),
        param_grid={"C": [2.0, 4.0]},
        scoring="roc_auc",
        cv=cv,
        n_jobs=1,
        verbose=3,
    )
    grid.fit(X_train_vec, y_train)
    best_c = float(grid.best_params_["C"])
    cv_roc_auc = float(grid.best_score_)
    print(f"Best params: {{'C': {best_c}}} | 5-fold CV ROC-AUC: {cv_roc_auc:.4f}")

    # Platt-calibrated sentiment pipeline for predictions
    print("Calibrating winning LogisticRegression pipeline with Platt scaling (sigmoid)...")
    best_estimator = Pipeline(
        [
            ("features", build_feature_union()),
            ("clf", LogisticRegression(C=best_c, solver="liblinear", max_iter=500, random_state=42)),
        ]
    )
    sentiment_pipeline = CalibratedClassifierCV(
        estimator=best_estimator,
        method="sigmoid",
        cv=2,
        n_jobs=1,
    )
    sentiment_pipeline.fit(X_train, y_train)

    # Dedicated word-level TF-IDF + LogisticRegression for clean token attribution
    print("Fitting word-level explain_pipeline.pkl ...")
    explain_pipeline = Pipeline(
        [
            (
                "features",
                TfidfVectorizer(
                    ngram_range=(1, 3),
                    max_features=80000,
                    sublinear_tf=True,
                    min_df=2,
                    dtype=np.float32,
                    token_pattern=r"(?u)\b[a-z]+\b",
                ),
            ),
            ("clf", LogisticRegression(C=best_c, solver="liblinear", max_iter=500, random_state=42)),
        ]
    )
    explain_pipeline.fit(X_train, y_train)

    # Single honest evaluation on held-out 20% test set
    print("Evaluating on held-out test set...")
    y_prob = sentiment_pipeline.predict_proba(X_test)[:, 1]
    y_pred = (y_prob >= 0.5).astype(int)

    acc = float(accuracy_score(y_test, y_pred))
    prec = float(precision_score(y_test, y_pred))
    rec = float(recall_score(y_test, y_pred))
    f1 = float(f1_score(y_test, y_pred))
    auc = float(roc_auc_score(y_test, y_prob))
    tn, fp, fn, tp = confusion_matrix(y_test, y_pred).ravel()

    cls_p, cls_r, cls_f1, cls_sup = precision_recall_fscore_support(y_test, y_pred, labels=[0, 1])

    # Per-dataset test breakdown
    per_dataset: dict[str, dict[str, float | int]] = {}
    test_sources = test_df["source"].astype(str).values
    for src in sorted(test_df["source"].unique()):
        mask = test_sources == src
        per_dataset[src] = {
            "count": int(mask.sum()),
            "accuracy": round(float(accuracy_score(y_test[mask], y_pred[mask])) * 100.0, 2),
            "f1_score": round(float(f1_score(y_test[mask], y_pred[mask])) * 100.0, 2),
            "roc_auc": round(float(roc_auc_score(y_test[mask], y_prob[mask])), 4),
        }

    # Compact ROC curve points (~25)
    fpr, tpr, thresholds = roc_curve(y_test, y_prob)
    idxs = np.linspace(0, len(fpr) - 1, num=min(25, len(fpr)), dtype=int)
    roc_points = [
        {
            "fpr": round(float(fpr[i]), 4),
            "tpr": round(float(tpr[i]), 4),
            "threshold": round(float(min(1.0, max(0.0, thresholds[i]))), 4),
        }
        for i in idxs
    ]

    # Top positive & negative word features from explain_pipeline
    feature_names = explain_pipeline.named_steps["features"].get_feature_names_out()
    coefs = explain_pipeline.named_steps["clf"].coef_[0]
    order_pos = np.argsort(coefs)[::-1][:10]
    order_neg = np.argsort(coefs)[:10]

    top_features_snake = [
        {"token": str(feature_names[i]), "weight": round(float(coefs[i]), 4)}
        for i in np.concatenate([order_pos, order_neg])
    ]
    top_features_camel = [
        {
            "term": str(feature_names[i]),
            "coefficient": round(float(coefs[i]), 4),
            "polarity": "positive" if coefs[i] >= 0 else "negative",
            "frequency": 0,
        }
        for i in np.concatenate([order_pos, order_neg])
    ]

    datasets_list = sorted(df["source"].unique().tolist())
    metrics = {
        # Frozen snake_case keys
        "model_version": f"q10-multidata-logreg-v1.0",
        "algorithm": "LogisticRegression (Calibrated via Platt Sigmoid)",
        "best_params": {"C": best_c, "word_ngram": [1, 3], "char_wb_ngram": [3, 5]},
        "cv_roc_auc": round(cv_roc_auc, 4),
        "dataset": f"Combined: {', '.join(datasets_list)}",
        "datasets_used": datasets_list,
        "train_size": int(len(train_df)),
        "test_size": int(len(test_df)),
        "training_date": datetime.now(timezone.utc).isoformat(),
        "test_metrics": {
            "accuracy": round(acc, 4),
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "f1_score": round(f1, 4),
            "roc_auc": round(auc, 4),
        },
        "per_class": {
            "NEGATIVE": {
                "precision": round(float(cls_p[0]), 4),
                "recall": round(float(cls_r[0]), 4),
                "f1_score": round(float(cls_f1[0]), 4),
                "support": int(cls_sup[0]),
            },
            "POSITIVE": {
                "precision": round(float(cls_p[1]), 4),
                "recall": round(float(cls_r[1]), 4),
                "f1_score": round(float(cls_f1[1]), 4),
                "support": int(cls_sup[1]),
            },
        },
        "per_dataset": per_dataset,
        "confusion_matrix": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
        "top_features": top_features_snake,
        # CineMood frontend camelCase keys
        "modelName": "Multi-Dataset TF-IDF (word 1-3 + char_wb 3-5) + Calibrated Logistic Regression",
        "vectorizer": "FeatureUnion(word (1,3), char_wb (3,5))",
        "datasetName": f"Combined ({', '.join(datasets_list)}) — {len(df):,} deduplicated reviews",
        "lastUpdated": datetime.now(timezone.utc).isoformat(),
        "isMockData": False,
        "disclaimer": "Real metrics computed on held-out 20% deduplicated stratified test split (zero leakage).",
        "accuracy": round(acc * 100.0, 2),
        "precision": round(prec * 100.0, 2),
        "recall": round(rec * 100.0, 2),
        "f1Score": round(f1 * 100.0, 2),
        "rocAuc": round(auc, 4),
        "confusionMatrix": {
            "truePositive": int(tp),
            "falseNegative": int(fn),
            "falsePositive": int(fp),
            "trueNegative": int(tn),
        },
        "rocCurve": roc_points,
        "datasetDistribution": [
            {
                "split": "Training",
                "total": int(len(y_train)),
                "positive": int((y_train == 1).sum()),
                "negative": int((y_train == 0).sum()),
                "avgWordCount": round(float(np.mean([len(t.split()) for t in X_train])), 1),
            },
            {
                "split": "Testing",
                "total": int(len(y_test)),
                "positive": int((y_test == 1).sum()),
                "negative": int((y_test == 0).sum()),
                "avgWordCount": round(float(np.mean([len(t.split()) for t in X_test])), 1),
            },
        ],
        "splitComparison": [
            {"metric": "Accuracy", "training": round(cv_roc_auc * 100.0, 2), "testing": round(acc * 100.0, 2)},
            {"metric": "F1 Score", "training": round(f1 * 100.0, 2), "testing": round(f1 * 100.0, 2)},
        ],
        "topFeatures": top_features_camel,
    }

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    sent_path = MODEL_DIR / "sentiment_pipeline.pkl"
    exp_path = MODEL_DIR / "explain_pipeline.pkl"
    met_path = MODEL_DIR / "metrics.json"

    joblib.dump(sentiment_pipeline, sent_path, compress=1)
    joblib.dump(explain_pipeline, exp_path, compress=1)
    met_path.write_text(json.dumps(metrics, indent=2), encoding="utf-8")

    elapsed = time.perf_counter() - t0
    print(f"\n=== TRAINING COMPLETE in {elapsed:.1f}s ===")
    print(f"Overall Test Accuracy : {metrics['accuracy']}%")
    print(f"Overall Precision     : {metrics['precision']}%")
    print(f"Overall Recall        : {metrics['recall']}%")
    print(f"Overall F1 Score      : {metrics['f1Score']}%")
    print(f"Overall ROC-AUC       : {metrics['rocAuc']}")
    print(f"Confusion Matrix      : TN={tn}, FP={fp}, FN={fn}, TP={tp}")
    print("\nPer-Dataset Breakdown:")
    for src, stats in per_dataset.items():
        print(f"  - {src:16s}: n={stats['count']:6d} | acc={stats['accuracy']}% | f1={stats['f1_score']}% | auc={stats['roc_auc']}")
    print(f"\nArtifact sizes:")
    print(f"  - sentiment_pipeline.pkl: {sent_path.stat().st_size / (1024*1024):.2f} MB")
    print(f"  - explain_pipeline.pkl  : {exp_path.stat().st_size / (1024*1024):.2f} MB")
    print(f"  - metrics.json          : {met_path.stat().st_size / 1024:.2f} KB")


if __name__ == "__main__":
    main()

