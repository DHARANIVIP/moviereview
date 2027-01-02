"""Production FastAPI inference service for Movie Review Mood / Sentiment Analysis (Q10 - Logistic Regression)."""

from __future__ import annotations

import io
import json
import os
import time
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, AsyncIterator, List, Literal

import joblib
import numpy as np
from fastapi import FastAPI, File, Form, HTTPException, Request, Response, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

if __package__:
    from .text_utils import normalize_text
else:
    from text_utils import normalize_text

DEFAULT_MODEL_DIR = str(Path(__file__).resolve().parent / "model")
BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR.parent / "frontend"
TOP_K_CONTRIBUTORS = 6


class ReviewRequest(BaseModel):
    """Single movie review classification request."""

    review: str = Field(..., min_length=1, max_length=10000)


class BatchReviewRequest(BaseModel):
    """Batch movie review classification request (max 100 reviews)."""

    reviews: List[str] = Field(..., min_length=1, max_length=100)


class TokenContributor(BaseModel):
    """Per-token linear contribution weight explaining a prediction."""

    token: str
    weight: float


class PredictResponse(BaseModel):
    """Frozen POST /predict response contract."""

    sentiment: Literal["POSITIVE", "NEGATIVE"]
    confidence: float
    positive_probability: float
    latency_ms: float
    top_contributors: List[TokenContributor]


class BatchPredictResponse(BaseModel):
    """POST /predict/batch response contract."""

    results: List[dict[str, Any]]
    count: int
    latency_ms: float


def _strip_feature_prefix(raw_name: str) -> str:
    if raw_name.startswith("word__"):
        return raw_name[6:]
    if raw_name.startswith("char__"):
        return raw_name[6:]
    return raw_name


def _compute_top_contributors(
    normalized_text: str,
    features: Any,
    feature_names: np.ndarray,
    coefs: np.ndarray,
    top_k: int = TOP_K_CONTRIBUTORS,
) -> List[TokenContributor]:
    """Compute top-k token contributions in O(nnz) via element-wise data * coefs[indices]."""
    matrix = features.transform([normalized_text]).tocsr()
    row = matrix[0]
    if row.nnz == 0:
        return []

    weights = row.data * coefs[row.indices]
    order = np.argsort(np.abs(weights))[::-1][:top_k]

    contributors: List[TokenContributor] = []
    for pos in order:
        weight = float(weights[pos])
        if weight == 0.0:
            continue
        token = _strip_feature_prefix(str(feature_names[row.indices[pos]]))
        contributors.append(TokenContributor(token=token, weight=round(weight, 4)))
    return contributors


def _score_normalized_review(normalized_text: str, state: Any) -> PredictResponse:
    start = time.perf_counter()
    probs = state.sentiment_pipeline.predict_proba([normalized_text])[0]
    pos_prob = float(np.clip(probs[1], 0.0, 1.0))
    sentiment: Literal["POSITIVE", "NEGATIVE"] = "POSITIVE" if pos_prob >= 0.5 else "NEGATIVE"
    confidence = (pos_prob if sentiment == "POSITIVE" else (1.0 - pos_prob)) * 100.0

    contributors = _compute_top_contributors(
        normalized_text=normalized_text,
        features=state.features,
        feature_names=state.feature_names,
        coefs=state.coefs,
        top_k=TOP_K_CONTRIBUTORS,
    )
    latency_ms = round((time.perf_counter() - start) * 1000.0, 2)

    return PredictResponse(
        sentiment=sentiment,
        confidence=round(confidence, 2),
        positive_probability=round(pos_prob, 4),
        latency_ms=latency_ms,
        top_contributors=contributors,
    )


def _load_artifacts(model_dir: Path) -> tuple[Any, Any, dict[str, Any]]:
    sentiment_path = model_dir / "sentiment_pipeline.pkl"
    explain_path = model_dir / "explain_pipeline.pkl"
    metrics_path = model_dir / "metrics.json"

    missing = [str(p) for p in (sentiment_path, explain_path, metrics_path) if not p.is_file()]
    if missing:
        raise RuntimeError(
            f"Missing required model artifact(s) in '{model_dir}': {', '.join(missing)}. "
            "Run process_data.py and train_model.py (or place trained artifacts in backend/model/)."
        )

    sentiment_pipeline = joblib.load(sentiment_path)
    explain_pipeline = joblib.load(explain_path)
    metrics: dict[str, Any] = json.loads(metrics_path.read_text(encoding="utf-8"))
    return sentiment_pipeline, explain_pipeline, metrics


def _get_cors_origins() -> List[str]:
    origins = ["http://localhost:3000", "http://127.0.0.1:3000"]
    for env_key in ("CORS_ORIGINS", "FRONTEND_ORIGIN"):
        raw = os.getenv(env_key, "")
        for item in raw.split(","):
            cleaned = item.strip()
            if cleaned and cleaned not in origins:
                origins.append(cleaned)
    return origins


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    model_dir = Path(os.getenv("MODEL_DIR", DEFAULT_MODEL_DIR))
    strict = os.getenv("STRICT_MODEL_CHECK", "false").lower() in {"1", "true", "yes"}

    app.state.model_ready = False
    app.state.sentiment_pipeline = None
    app.state.explain_pipeline = None
    app.state.metrics = None
    app.state.features = None
    app.state.feature_names = None
    app.state.coefs = None

    try:
        sentiment_pipeline, explain_pipeline, metrics = _load_artifacts(model_dir)
        features = explain_pipeline.named_steps["features"]
        clf = explain_pipeline.named_steps.get("clf") or explain_pipeline.named_steps["classifier"]

        app.state.sentiment_pipeline = sentiment_pipeline
        app.state.explain_pipeline = explain_pipeline
        app.state.metrics = metrics
        app.state.features = features
        app.state.feature_names = features.get_feature_names_out()
        app.state.coefs = clf.coef_[0]
        app.state.model_ready = True
    except RuntimeError:
        if strict:
            raise
    yield


app = FastAPI(
    title="Movie Review Mood / Sentiment Analysis API",
    version="1.0.0",
    description="Q10 Supervised Logistic Regression sentiment inference and token explainability API.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_cors_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["X-Inference-Ms"],
)

def _serve_frontend_page(filename: str) -> FileResponse:
    page_path = FRONTEND_DIR / filename
    if not page_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Frontend page '{filename}' not found.",
        )
    return FileResponse(path=str(page_path), media_type="text/html")


for _asset_folder in ("css", "js", "assets"):
    _asset_path = FRONTEND_DIR / _asset_folder
    if _asset_path.is_dir():
        app.mount(f"/{_asset_folder}", StaticFiles(directory=str(_asset_path)), name=f"frontend_{_asset_folder}")


@app.get("/", include_in_schema=False)
@app.get("/index.html", include_in_schema=False)
def page_overview() -> FileResponse:
    return _serve_frontend_page("index.html")


@app.get("/analyze", include_in_schema=False)
@app.get("/analyze.html", include_in_schema=False)
@app.get("/analyzer", include_in_schema=False)
def page_analyzer() -> FileResponse:
    return _serve_frontend_page("analyze.html")


@app.get("/history", include_in_schema=False)
@app.get("/history.html", include_in_schema=False)
def page_history() -> FileResponse:
    return _serve_frontend_page("history.html")


@app.get("/model-insights", include_in_schema=False)
@app.get("/model-insights.html", include_in_schema=False)
@app.get("/insights", include_in_schema=False)
def page_insights() -> FileResponse:
    return _serve_frontend_page("model-insights.html")


@app.get("/health", tags=["system"])
def health(request: Request) -> dict[str, Any]:
    if not request.app.state.model_ready:
        return {
            "status": "waiting_for_model",
            "model_version": "untrained",
            "detail": "Run backend/train_model.py to generate model artifacts.",
        }
    model_version = str(request.app.state.metrics.get("model_version", "unknown"))
    return {"status": "ok", "model_version": model_version}


@app.get("/metrics", tags=["telemetry"])
def get_metrics(request: Request) -> dict[str, Any]:
    if not request.app.state.model_ready or request.app.state.metrics is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model metrics not ready yet. Run backend/train_model.py first.",
        )
    return request.app.state.metrics


@app.post("/transcribe", tags=["inference"])
async def transcribe_audio(
    audio: UploadFile = File(...),
    language: str = Form("en-IN"),
) -> dict[str, Any]:
    """Transcribe uploaded WAV audio using Python SpeechRecognition (no faster-whisper)."""
    raw = await audio.read()
    if not raw:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded audio file is empty.",
        )

    try:
        import speech_recognition as sr
    except ImportError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="SpeechRecognition not installed. Run: pip install SpeechRecognition",
        ) from exc

    safe_lang = language if language in {"en-IN", "ta-IN", "en-US"} else "en-IN"
    start = time.perf_counter()
    recognizer = sr.Recognizer()

    try:
        with sr.AudioFile(io.BytesIO(raw)) as source:
            audio_data = recognizer.record(source)
        text = recognizer.recognize_google(audio_data, language=safe_lang)
    except sr.UnknownValueError:
        text = ""
    except sr.RequestError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Speech service unreachable ({exc}). Check internet/firewall.",
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Could not process audio: {exc}",
        ) from exc

    return {
        "text": text.strip(),
        "language": safe_lang,
        "latency_ms": round((time.perf_counter() - start) * 1000.0, 2),
    }


@app.post("/predict", response_model=PredictResponse, tags=["inference"])
def predict(
    payload: ReviewRequest,
    request: Request,
    response: Response,
) -> PredictResponse:
    if not request.app.state.model_ready:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model not trained yet. Run backend/train_model.py first.",
        )
    normalized = normalize_text(payload.review)
    if not normalized:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Review contains no alphabetic content after normalization.",
        )

    result = _score_normalized_review(normalized, request.app.state)
    response.headers["X-Inference-Ms"] = f"{result.latency_ms:.2f}"
    return result


@app.post("/predict/batch", response_model=BatchPredictResponse, tags=["inference"])
def predict_batch(
    payload: BatchReviewRequest,
    request: Request,
    response: Response,
) -> BatchPredictResponse:
    if not request.app.state.model_ready:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model not trained yet. Run backend/train_model.py first.",
        )
    start = time.perf_counter()
    results: List[dict[str, Any]] = []

    for raw_review in payload.reviews:
        normalized = normalize_text(raw_review)
        if not normalized:
            results.append({"error": "Empty review skipped"})
            continue
        prediction = _score_normalized_review(normalized, request.app.state)
        results.append(prediction.model_dump())

    total_latency_ms = round((time.perf_counter() - start) * 1000.0, 2)
    response.headers["X-Inference-Ms"] = f"{total_latency_ms:.2f}"

    return BatchPredictResponse(
        results=results,
        count=len(results),
        latency_ms=total_latency_ms,
    )
