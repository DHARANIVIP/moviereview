"""Contract and edge-case tests for the Q10 Logistic Regression FastAPI backend."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import joblib
import pytest
from fastapi.testclient import TestClient
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import FeatureUnion, Pipeline

BACKEND_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = BACKEND_DIR.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from backend.main import app
from backend.text_utils import normalize_text

EXPECTED_METRICS_KEYS = {
    "model_version",
    "algorithm",
    "best_params",
    "cv_roc_auc",
    "dataset",
    "test_metrics",
    "confusion_matrix",
    "top_features",
}


def _build_features() -> FeatureUnion:
    return FeatureUnion(
        [
            ("word", TfidfVectorizer(ngram_range=(1, 3), sublinear_tf=True)),
            ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True)),
        ]
    )


@pytest.fixture()
def model_dir(tmp_path: Path) -> Path:
    """Create temporary valid Q10 model artifacts for isolated API testing."""
    samples = [
        "great movie loved every minute brilliant acting",
        "amazing film not bad at all sharp pacing",
        "wonderful masterpiece superb cinematography",
        "excellent story very engaging and sharp pacing",
        "fantastic direction brilliant performances",
        "loved this movie really great and uplifting",
        "not bad at all actually much better than expected",
        "incredible film entertaining from start to finish",
        "terrible movie awful acting boring waste of time",
        "horrible film dull pacing lifeless script",
        "worst movie ever made completely unwatchable",
        "bad direction clunky dialogue and tedious plot",
        "disappointing and forgettable total misfire",
        "painfully boring weak acting poor editing",
        "not good at all terribly slow and dull",
        "awful story embarrassing performances waste",
    ]
    labels = [1] * 8 + [0] * 8
    normalized = [normalize_text(s) for s in samples]

    explain_pipeline = Pipeline(
        [
            ("features", TfidfVectorizer(ngram_range=(1, 3), sublinear_tf=True)),
            ("clf", LogisticRegression(C=3.0, max_iter=1000, random_state=42)),
        ]
    )
    explain_pipeline.fit(normalized, labels)

    base_pipeline = Pipeline(
        [
            ("features", _build_features()),
            ("clf", LogisticRegression(C=3.0, max_iter=1000, random_state=42)),
        ]
    )
    sentiment_pipeline = CalibratedClassifierCV(estimator=base_pipeline, method="sigmoid", cv=3)
    sentiment_pipeline.fit(normalized, labels)

    metrics = {
        "model_version": "q10-test-logreg-v1.0",
        "algorithm": "LogisticRegression",
        "best_params": {"C": 3.0},
        "cv_roc_auc": 0.9625,
        "dataset": "Combined IMDb + Rotten Tomatoes + SST-2 (fixture)",
        "test_metrics": {
            "accuracy": 0.91,
            "precision": 0.91,
            "recall": 0.91,
            "f1_score": 0.91,
            "roc_auc": 0.96,
        },
        "confusion_matrix": {"tn": 4500, "fp": 500, "fn": 400, "tp": 4600},
        "top_features": [{"token": "great", "weight": 2.1}, {"token": "awful", "weight": -2.3}],
    }

    joblib.dump(sentiment_pipeline, tmp_path / "sentiment_pipeline.pkl")
    joblib.dump(explain_pipeline, tmp_path / "explain_pipeline.pkl")
    (tmp_path / "metrics.json").write_text(json.dumps(metrics), encoding="utf-8")
    return tmp_path


@pytest.fixture()
def client(model_dir: Path, monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("MODEL_DIR", str(model_dir))
    with TestClient(app) as test_client:
        yield test_client


def test_normalize_text_preserves_negations_and_strips_noise():
    raw = "<br /><b>Can't</b> believe it's not bad! Visit https://example.com 123"
    assert normalize_text(raw) == "cannot believe it is not bad visit"


def test_missing_artifacts_fail_loudly(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("MODEL_DIR", str(tmp_path))
    monkeypatch.setenv("STRICT_MODEL_CHECK", "true")
    with pytest.raises(RuntimeError, match="Missing required model artifact"):
        with TestClient(app):
            pass


def test_health_returns_ok_and_model_version(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok", "model_version": "q10-test-logreg-v1.0"}


def test_metrics_returns_expected_keys(client: TestClient):
    res = client.get("/metrics")
    assert res.status_code == 200
    body = res.json()
    assert EXPECTED_METRICS_KEYS.issubset(body.keys())
    assert body["model_version"] == "q10-test-logreg-v1.0"


def test_predict_positive_review(client: TestClient):
    res = client.post(
        "/predict",
        json={"review": "A great movie with brilliant acting and superb cinematography."},
    )
    assert res.status_code == 200
    assert "X-Inference-Ms" in res.headers
    body = res.json()
    assert body["sentiment"] == "POSITIVE"
    assert 0.5 <= body["positive_probability"] <= 1.0
    assert 0.0 <= body["confidence"] <= 100.0
    assert isinstance(body["latency_ms"], float)
    assert 1 <= len(body["top_contributors"]) <= 6


def test_predict_negative_review(client: TestClient):
    res = client.post(
        "/predict",
        json={"review": "Terrible movie with awful acting and a boring waste of time."},
    )
    assert res.status_code == 200
    assert res.json()["sentiment"] == "NEGATIVE"


def test_predict_negation_flip(client: TestClient):
    res = client.post("/predict", json={"review": "Not bad at all, sharp pacing."})
    assert res.status_code == 200
    assert res.json()["sentiment"] == "POSITIVE"


def test_predict_strips_html_tags(client: TestClient):
    res = client.post("/predict", json={"review": "<br /><b>Great movie!</b>"})
    assert res.status_code == 200
    assert res.json()["sentiment"] == "POSITIVE"


@pytest.mark.parametrize("bad_review", ["", "   \n\t  ", "!!! ... ??? 12345", "<br /><b></b>"])
def test_predict_rejects_invalid_reviews(client: TestClient, bad_review: str):
    res = client.post("/predict", json={"review": bad_review})
    assert res.status_code == 422


def test_predict_batch_mixed_valid_and_empty(client: TestClient):
    res = client.post(
        "/predict/batch",
        json={
            "reviews": [
                "Great movie, loved every minute!",
                "   ",
                "Terrible film, awful acting.",
                "!!!",
            ]
        },
    )
    assert res.status_code == 200
    assert "X-Inference-Ms" in res.headers
    body = res.json()
    assert body["count"] == 4
    assert isinstance(body["latency_ms"], float)
    assert body["results"][0]["sentiment"] == "POSITIVE"
    assert body["results"][1] == {"error": "Empty review skipped"}
    assert body["results"][2]["sentiment"] == "NEGATIVE"
    assert body["results"][3] == {"error": "Empty review skipped"}


def test_predict_batch_enforces_max_100(client: TestClient):
    res = client.post("/predict/batch", json={"reviews": ["great movie"] * 101})
    assert res.status_code == 422
