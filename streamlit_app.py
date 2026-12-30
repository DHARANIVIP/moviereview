"""CineMood — Q10 Movie Review Mood (Streamlit Production App)."""

from __future__ import annotations

import json
import sys
import time
from datetime import datetime
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
import streamlit as st

ROOT = Path(__file__).resolve().parent
BACKEND_DIR = ROOT / "backend"
MODEL_DIR = BACKEND_DIR / "model"

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from text_utils import normalize_text  # noqa: E402

SAMPLE_REVIEWS = {
    "In the Mood for Love (Positive)": (
        "In the Mood for Love",
        "Every corridor frame breathes with aching elegance. Wong Kar-wai transforms unspoken longing into pure visual poetry, carried by hypnotic cinematography and two unforgettable performances.",
    ),
    "Rebel Moon (Negative)": (
        "Rebel Moon",
        "Beneath all the glossy slow-motion spectacle lies a hollow, derivative script devoid of soul. The pacing drags mercilessly and the dialogue rings flat and uninspired.",
    ),
    "Aftersun (Positive)": (
        "Aftersun",
        "Charlotte Wells captures the fragile ache of childhood memory with astonishing tenderness. Subtle, devastating, and brilliantly edited.",
    ),
}

st.set_page_config(
    page_title="CineMood — Movie Review Mood",
    page_icon="🎬",
    layout="wide",
)

# Warm editorial cream styling matching CineMood
st.markdown(
    """
    <style>
      .stApp { background-color: #F5F3EE; color: #18181B; }
      h1, h2, h3 { font-family: Georgia, 'Playfair Display', serif; color: #18181B; }
      .verdict-pos { color: #1F6E56; font-size: 2.2rem; font-weight: 700; font-family: Georgia, serif; }
      .verdict-neg { color: #B03030; font-size: 2.2rem; font-weight: 700; font-family: Georgia, serif; }
      .token-pos { display: inline-block; margin: 3px; padding: 4px 10px; border-radius: 3px;
                   background: rgba(31, 110, 86, 0.10); color: #1F6E56; border: 1px solid rgba(31, 110, 86, 0.25); font-family: monospace; font-size: 13px; }
      .token-neg { display: inline-block; margin: 3px; padding: 4px 10px; border-radius: 3px;
                   background: rgba(176, 48, 48, 0.10); color: #B03030; border: 1px solid rgba(176, 48, 48, 0.25); font-family: monospace; font-size: 13px; }
    </style>
    """,
    unsafe_allow_html=True,
)


@st.cache_resource(show_spinner="Loading Q10 Logistic Regression model...")
def load_artifacts() -> tuple[Any, Any, np.ndarray, np.ndarray, dict[str, Any]]:
    sentiment_path = MODEL_DIR / "sentiment_pipeline.pkl"
    explain_path = MODEL_DIR / "explain_pipeline.pkl"
    metrics_path = MODEL_DIR / "metrics.json"

    missing = [str(p) for p in (sentiment_path, explain_path, metrics_path) if not p.is_file()]
    if missing:
        raise FileNotFoundError(
            f"Missing model artifacts: {', '.join(missing)}. Run backend/train_model.py first."
        )

    sentiment_pipeline = joblib.load(sentiment_path)
    explain_pipeline = joblib.load(explain_path)
    metrics = json.loads(metrics_path.read_text(encoding="utf-8"))

    features = explain_pipeline.named_steps["features"]
    clf = explain_pipeline.named_steps.get("clf") or explain_pipeline.named_steps["classifier"]
    feature_names = features.get_feature_names_out()
    coefs = clf.coef_[0]
    return sentiment_pipeline, features, feature_names, coefs, metrics


def predict_review(
    raw_review: str,
    sentiment_pipeline: Any,
    features: Any,
    feature_names: np.ndarray,
    coefs: np.ndarray,
    top_k: int = 6,
) -> dict[str, Any]:
    cleaned = normalize_text(raw_review)
    if not cleaned:
        raise ValueError("Review contains no alphabetic content after normalization.")

    start = time.perf_counter()
    probs = sentiment_pipeline.predict_proba([cleaned])[0]
    pos_prob = float(np.clip(probs[1], 0.0, 1.0))
    sentiment = "POSITIVE" if pos_prob >= 0.5 else "NEGATIVE"
    confidence = (pos_prob if sentiment == "POSITIVE" else (1.0 - pos_prob)) * 100.0

    matrix = features.transform([cleaned]).tocsr()
    row = matrix[0]
    contributors: list[dict[str, Any]] = []
    if row.nnz > 0:
        weights = row.data * coefs[row.indices]
        order = np.argsort(np.abs(weights))[::-1][:top_k]
        for pos in order:
            w = float(weights[pos])
            if w != 0.0:
                tok = str(feature_names[row.indices[pos]])
                if tok.startswith("word__") or tok.startswith("char__"):
                    tok = tok.split("__", 1)[1]
                contributors.append({"token": tok, "weight": round(w, 4)})

    latency_ms = round((time.perf_counter() - start) * 1000.0, 2)
    return {
        "sentiment": sentiment,
        "confidence": round(confidence, 2),
        "positive_probability": round(pos_prob * 100.0, 2),
        "negative_probability": round((1.0 - pos_prob) * 100.0, 2),
        "latency_ms": latency_ms,
        "top_contributors": contributors,
    }


def main() -> None:
    if "history" not in st.session_state:
        st.session_state.history = []
    if "movie_title" not in st.session_state:
        st.session_state.movie_title = ""
    if "review_text" not in st.session_state:
        st.session_state.review_text = ""

    sentiment_pipeline, features, feature_names, coefs, metrics = load_artifacts()
    tm = metrics.get("test_metrics", {})
    acc_pct = tm.get("accuracy", 0.0) * 100.0
    prec_pct = tm.get("precision", 0.0) * 100.0
    rec_pct = tm.get("recall", 0.0) * 100.0
    f1_pct = tm.get("f1_score", 0.0) * 100.0
    roc_auc = tm.get("roc_auc", 0.0)

    st.title("🎬 CineMood — Movie Review Mood")
    st.caption(
        f"3rd Year AUTO OPS (Q10) · Supervised Logistic Regression · "
        f"Holdout Accuracy: **{acc_pct:.2f}%** · ROC-AUC: **{roc_auc:.4f}**"
    )

    tab_analyze, tab_history, tab_insights = st.tabs(
        ["Review Analyzer", "Review History", "Model Insights"]
    )

    with tab_analyze:
        col_left, col_right = st.columns([1.3, 1], gap="large")

        with col_left:
            sample_cols = st.columns(len(SAMPLE_REVIEWS))
            for idx, (label, (title, body)) in enumerate(SAMPLE_REVIEWS.items()):
                if sample_cols[idx].button(label, use_container_width=True):
                    st.session_state.movie_title = title
                    st.session_state.review_text = body

            movie_title = st.text_input(
                "Movie Name",
                key="movie_title",
                placeholder="In the Mood for Love",
                max_chars=120,
            )
            review_text = st.text_area(
                "Movie Review",
                key="review_text",
                height=220,
                max_chars=10000,
                placeholder="Write or paste a movie review (or press Win + H for Windows Voice Typing)...",
            )

            words = len(review_text.strip().split()) if review_text.strip() else 0
            st.caption(f"{words} words · {len(review_text)} / 10,000 chars")

            analyze_clicked = st.button("Analyze Review →", type="primary")

        with col_right:
            st.subheader("Verdict")
            if analyze_clicked:
                if not review_text.strip():
                    st.error("Please enter a movie review before analyzing.")
                else:
                    try:
                        res = predict_review(
                            review_text, sentiment_pipeline, features, feature_names, coefs
                        )
                        st.session_state.last_result = {
                            "movie_title": movie_title.strip() or "Untitled Film",
                            "review_text": review_text.strip(),
                            **res,
                        }
                        st.session_state.history.insert(
                            0,
                            {
                                "Date": datetime.now().strftime("%b %d %I:%M %p"),
                                "Movie Name": movie_title.strip() or "Untitled Film",
                                "Movie Review": review_text.strip()[:120],
                                "Sentiment": res["sentiment"],
                                "Confidence (%)": res["confidence"],
                                "Latency (ms)": res["latency_ms"],
                            },
                        )
                    except ValueError as exc:
                        st.error(str(exc))

            last = st.session_state.get("last_result")
            if not last:
                st.info("Enter a film review on the left or pick a sample to reveal its sentiment verdict.")
            else:
                css_cls = "verdict-pos" if last["sentiment"] == "POSITIVE" else "verdict-neg"
                st.markdown(f"**{last['movie_title']}**")
                st.markdown(
                    f'<div class="{css_cls}">{last["sentiment"].title()} · {last["confidence"]:.2f}%</div>',
                    unsafe_allow_html=True,
                )
                st.progress(last["positive_probability"] / 100.0)
                st.caption(
                    f"Positive: {last['positive_probability']:.2f}% · "
                    f"Negative: {last['negative_probability']:.2f}% · "
                    f"Latency: {last['latency_ms']:.2f} ms"
                )

                st.markdown("**Key Contributing Words**")
                if last["top_contributors"]:
                    chips = []
                    for item in last["top_contributors"]:
                        cls = "token-pos" if item["weight"] >= 0 else "token-neg"
                        sign = "+" if item["weight"] > 0 else ""
                        chips.append(
                            f'<span class="{cls}">{item["token"]} ({sign}{item["weight"]:.2f})</span>'
                        )
                    st.markdown(" ".join(chips), unsafe_allow_html=True)
                else:
                    st.caption("No standout keywords detected.")

    with tab_history:
        st.subheader("Session Review History")
        hist = st.session_state.history
        if not hist:
            st.info("No reviews analyzed yet in this session.")
        else:
            df_hist = pd.DataFrame(hist)
            st.dataframe(df_hist, use_container_width=True, hide_index=True)
            csv_bytes = df_hist.to_csv(index=False).encode("utf-8")
            c1, c2 = st.columns([1, 4])
            c1.download_button("Export CSV", data=csv_bytes, file_name="cinemood_history.csv", mime="text/csv")
            if c2.button("Clear History"):
                st.session_state.history = []
                st.rerun()

    with tab_insights:
        st.subheader("Model Evaluation Metrics (Held-Out Test Split)")
        k1, k2, k3, k4, k5 = st.columns(5)
        k1.metric("Accuracy", f"{acc_pct:.2f}%")
        k2.metric("Precision", f"{prec_pct:.2f}%")
        k3.metric("Recall", f"{rec_pct:.2f}%")
        k4.metric("F1 Score", f"{f1_pct:.2f}%")
        k5.metric("ROC-AUC", f"{roc_auc:.4f}")

        cm = metrics.get("confusion_matrix", {})
        if cm:
            st.markdown("**Confusion Matrix**")
            cm_df = pd.DataFrame(
                [
                    {"Actual \\ Predicted": "Negative", "Pred Negative": cm.get("tn", 0), "Pred Positive": cm.get("fp", 0)},
                    {"Actual \\ Predicted": "Positive", "Pred Negative": cm.get("fn", 0), "Pred Positive": cm.get("tp", 0)},
                ]
            )
            st.dataframe(cm_df, use_container_width=True, hide_index=True)

        top_feats = metrics.get("top_features", [])
        if top_feats:
            st.markdown("**Top Weighted Features**")
            st.dataframe(pd.DataFrame(top_feats), use_container_width=True, hide_index=True)


if __name__ == "__main__":
    main()
