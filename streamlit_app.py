"""CineMood — Q10 Movie Review Mood (Complete Streamlit Web App)."""

from __future__ import annotations

import base64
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
import streamlit.components.v1 as components

ROOT = Path(__file__).resolve().parent
BACKEND_DIR = ROOT / "backend"
MODEL_DIR = BACKEND_DIR / "model"
HERO_IMG_PATH = ROOT / "frontend" / "public" / "images" / "hero-cinema.jpg"

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from text_utils import normalize_text  # noqa: E402

SAMPLE_REVIEWS = {
    "In the Mood for Love": (
        "In the Mood for Love",
        "Every corridor frame breathes with aching elegance. Wong Kar-wai transforms unspoken longing into pure visual poetry, carried by hypnotic cinematography and two unforgettable performances.",
    ),
    "Rebel Moon": (
        "Rebel Moon",
        "Beneath all the glossy slow-motion spectacle lies a hollow, derivative script devoid of soul. The pacing drags mercilessly and the dialogue rings flat and uninspired.",
    ),
    "Aftersun": (
        "Aftersun",
        "Charlotte Wells captures the fragile ache of childhood memory with astonishing tenderness. Subtle, devastating, and brilliantly edited.",
    ),
}

PAGES = ["Overview", "Analyze", "Review History", "Model Insights"]

st.set_page_config(
    page_title="CineMood — Movie Review Mood",
    page_icon="🎬",
    layout="wide",
    initial_sidebar_state="collapsed",
)


@st.cache_data
def get_hero_image_b64() -> str:
    if HERO_IMG_PATH.is_file():
        return base64.b64encode(HERO_IMG_PATH.read_bytes()).decode("ascii")
    return ""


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
    top_k: int = 8,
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


def inject_styles() -> None:
    st.markdown(
        """
        <style>
          .stApp {
            background-color: #F5F3EE;
            color: #18181B;
          }
          .block-container {
            padding-top: 1.5rem;
            padding-bottom: 2.5rem;
            max-width: 1200px;
          }
          h1, h2, h3, .cm-serif {
            font-family: Georgia, 'Playfair Display', serif !important;
            color: #18181B;
          }
          .cm-brand {
            font-family: Georgia, 'Playfair Display', serif;
            font-size: 1.45rem;
            font-weight: 700;
            color: #18181B;
            letter-spacing: -0.02em;
          }
          .cm-hero {
            position: relative;
            border-radius: 8px;
            overflow: hidden;
            padding: 3.2rem 2.6rem;
            color: #F5F5F5;
            background-color: #0E1012;
            background-size: cover;
            background-position: center;
            border: 1px solid #27272A;
            margin-bottom: 1.4rem;
          }
          .cm-hero h1 {
            color: #F5F5F5 !important;
            font-size: 2.9rem;
            line-height: 1.08;
            margin: 0 0 0.75rem 0;
          }
          .cm-hero p {
            color: #E4E4E7;
            font-size: 1.12rem;
            max-width: 560px;
            margin: 0;
          }
          .cm-kpi {
            background: #FFFFFF;
            border: 1px solid #E4E0D7;
            border-top: 3px solid #EAB54A;
            border-radius: 6px;
            padding: 1.1rem 1.25rem;
          }
          .cm-kpi-label {
            font-size: 0.82rem;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: #71717A;
            font-weight: 600;
          }
          .cm-kpi-val {
            font-family: Georgia, serif;
            font-size: 2rem;
            font-weight: 700;
            color: #18181B;
            margin: 0.25rem 0;
          }
          .cm-kpi-sub {
            font-size: 0.82rem;
            color: #52525B;
          }
          .cm-card {
            background: #FFFFFF;
            border: 1px solid #E4E0D7;
            border-radius: 6px;
            padding: 1.4rem 1.5rem;
          }
          .verdict-pos {
            color: #1F6E56;
            font-size: 2.15rem;
            font-weight: 700;
            font-family: Georgia, serif;
            margin: 0.2rem 0 0.6rem 0;
          }
          .verdict-neg {
            color: #B03030;
            font-size: 2.15rem;
            font-weight: 700;
            font-family: Georgia, serif;
            margin: 0.2rem 0 0.6rem 0;
          }
          .token-pos {
            display: inline-block;
            margin: 3px;
            padding: 4px 10px;
            border-radius: 4px;
            background: rgba(31, 110, 86, 0.10);
            color: #1F6E56;
            border: 1px solid rgba(31, 110, 86, 0.25);
            font-family: monospace;
            font-size: 13px;
          }
          .token-neg {
            display: inline-block;
            margin: 3px;
            padding: 4px 10px;
            border-radius: 4px;
            background: rgba(176, 48, 48, 0.10);
            color: #B03030;
            border: 1px solid rgba(176, 48, 48, 0.25);
            font-family: monospace;
            font-size: 13px;
          }
          .cm-footer {
            margin-top: 2.5rem;
            padding-top: 1rem;
            border-top: 1px solid #E4E0D7;
            color: #71717A;
            font-size: 0.85rem;
            display: flex;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 0.5rem;
          }
          /* Primary gold button styling */
          div.stButton > button[kind="primary"] {
            background-color: #EAB54A;
            color: #151719;
            border: 1px solid #D99B26;
            font-weight: 600;
          }
          div.stButton > button[kind="primary"]:hover {
            background-color: #F5C518;
            color: #151719;
          }
        </style>
        """,
        unsafe_allow_html=True,
    )


def _set_page(page: str) -> None:
    st.session_state.page = page


def _load_sample(title: str, body: str) -> None:
    st.session_state.movie_title = title
    st.session_state.review_text = body


def _clear_editor() -> None:
    st.session_state.movie_title = ""
    st.session_state.review_text = ""
    st.session_state.last_result = None


def render_header() -> None:
    col_brand, col_nav = st.columns([1.2, 2.2], vertical_alignment="center")
    with col_brand:
        st.markdown('<div class="cm-brand">🎬 CineMood</div>', unsafe_allow_html=True)
    with col_nav:
        nav_cols = st.columns(len(PAGES))
        for idx, name in enumerate(PAGES):
            is_active = st.session_state.page == name
            nav_cols[idx].button(
                name,
                key=f"nav_{name}",
                type="primary" if is_active else "secondary",
                use_container_width=True,
                on_click=_set_page,
                args=(name,),
            )
    st.divider()


def render_overview(metrics: dict[str, Any]) -> None:
    tm = metrics.get("test_metrics", {})
    acc_pct = tm.get("accuracy", 0.0) * 100.0
    hist = st.session_state.history
    total = len(hist)
    pos_count = sum(1 for item in hist if item["Sentiment"] == "POSITIVE")
    neg_count = sum(1 for item in hist if item["Sentiment"] == "NEGATIVE")
    avg_conf = (sum(item["Confidence (%)"] for item in hist) / total) if total else 0.0
    pos_rate = (pos_count / total * 100.0) if total else 0.0
    neg_rate = (neg_count / total * 100.0) if total else 0.0

    hero_b64 = get_hero_image_b64()
    bg_css = (
        f"background-image: linear-gradient(90deg, rgba(10,11,13,0.92) 0%, rgba(14,16,18,0.68) 60%, rgba(14,16,18,0.45) 100%), url('data:image/jpeg;base64,{hero_b64}');"
        if hero_b64
        else "background: linear-gradient(135deg, #111317 0%, #27221B 100%);"
    )

    st.markdown(
        f"""
        <div class="cm-hero" style="{bg_css}">
          <h1>Every Review Tells a Story.</h1>
          <p>Discover audience sentiment through movie reviews powered by TF-IDF &amp; Calibrated Logistic Regression.</p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    c1, c2, _ = st.columns([1.1, 1.1, 3])
    c1.button(
        "Analyze Review →",
        type="primary",
        use_container_width=True,
        on_click=_set_page,
        args=("Analyze",),
    )
    c2.button(
        "Model Insights →",
        use_container_width=True,
        on_click=_set_page,
        args=("Model Insights",),
    )

    st.markdown("### Session & Model Snapshot")
    k1, k2, k3, k4 = st.columns(4)
    k1.markdown(
        f'<div class="cm-kpi"><div class="cm-kpi-label">Total Reviews</div>'
        f'<div class="cm-kpi-val">{total}</div>'
        f'<div class="cm-kpi-sub">{avg_conf:.1f}% avg. confidence</div></div>',
        unsafe_allow_html=True,
    )
    k2.markdown(
        f'<div class="cm-kpi" style="border-top-color:#1F6E56;"><div class="cm-kpi-label">Positive Reviews</div>'
        f'<div class="cm-kpi-val" style="color:#1F6E56;">{pos_count}</div>'
        f'<div class="cm-kpi-sub">{pos_rate:.1f}% of session</div></div>',
        unsafe_allow_html=True,
    )
    k3.markdown(
        f'<div class="cm-kpi" style="border-top-color:#B03030;"><div class="cm-kpi-label">Negative Reviews</div>'
        f'<div class="cm-kpi-val" style="color:#B03030;">{neg_count}</div>'
        f'<div class="cm-kpi-sub">{neg_rate:.1f}% of session</div></div>',
        unsafe_allow_html=True,
    )
    k4.markdown(
        f'<div class="cm-kpi"><div class="cm-kpi-label">Model Accuracy</div>'
        f'<div class="cm-kpi-val">{acc_pct:.2f}%</div>'
        f'<div class="cm-kpi-sub">Holdout test set ({metrics.get("test_size", 0):,} reviews)</div></div>',
        unsafe_allow_html=True,
    )


def render_voice_helper() -> None:
    with st.expander("🎙️ Voice Input Helper (Chrome / Edge)", expanded=False):
        st.caption(
            "Speak your review below, then copy and paste it into the Movie Review box (or press **Win + H** directly inside the Movie Review box on Windows)."
        )
        components.html(
            """
            <div style="font-family: sans-serif; display: flex; flex-direction: column; gap: 8px;">
              <div style="display: flex; gap: 8px; align-items: center;">
                <button id="micBtn" style="padding: 6px 14px; border-radius: 4px; border: 1px solid #D99B26; background: #EAB54A; color: #151719; font-weight: 600; cursor: pointer;">
                  Start Voice Input
                </button>
                <button id="copyBtn" style="padding: 6px 12px; border-radius: 4px; border: 1px solid #D4D4D8; background: #FFFFFF; color: #18181B; cursor: pointer;">
                  Copy Transcript
                </button>
                <span id="status" style="font-size: 13px; color: #52525B;">Ready</span>
              </div>
              <textarea id="transcript" rows="3" placeholder="Spoken words will appear here..." style="width: 100%; padding: 8px; border-radius: 4px; border: 1px solid #D4D4D8; font-size: 14px;"></textarea>
            </div>
            <script>
              const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
              const micBtn = document.getElementById("micBtn");
              const copyBtn = document.getElementById("copyBtn");
              const statusEl = document.getElementById("status");
              const box = document.getElementById("transcript");
              let rec = null;
              let listening = false;
              let finalText = "";

              if (!SpeechRec) {
                statusEl.textContent = "SpeechRecognition not supported in this browser (use Chrome/Edge or Win+H).";
                micBtn.disabled = true;
              } else {
                rec = new SpeechRec();
                rec.continuous = true;
                rec.interimResults = true;
                rec.lang = "en-US";
                rec.onresult = (e) => {
                  let interim = "";
                  for (let i = e.resultIndex; i < e.results.length; i++) {
                    const t = e.results[i][0].transcript;
                    if (e.results[i].isFinal) finalText += (finalText ? " " : "") + t.trim();
                    else interim += t;
                  }
                  box.value = (finalText + (interim ? " " + interim : "")).trim();
                };
                rec.onerror = (e) => {
                  statusEl.textContent = "Mic error: " + e.error;
                  listening = false;
                  micBtn.textContent = "Start Voice Input";
                };
                rec.onend = () => {
                  if (listening) {
                    listening = false;
                    micBtn.textContent = "Start Voice Input";
                    statusEl.textContent = "Stopped";
                  }
                };
              }

              micBtn.onclick = () => {
                if (!rec) return;
                if (!listening) {
                  finalText = box.value.trim();
                  listening = true;
                  rec.start();
                  micBtn.textContent = "Stop Listening";
                  statusEl.textContent = "Listening — speak now...";
                } else {
                  listening = false;
                  rec.stop();
                  micBtn.textContent = "Start Voice Input";
                  statusEl.textContent = "Stopped";
                }
              };

              copyBtn.onclick = async () => {
                if (!box.value) return;
                await navigator.clipboard.writeText(box.value);
                statusEl.textContent = "Copied! Paste into Movie Review.";
              };
            </script>
            """,
            height=155,
        )


def render_analyze(
    sentiment_pipeline: Any,
    features: Any,
    feature_names: np.ndarray,
    coefs: np.ndarray,
) -> None:
    st.markdown("## Review Analyzer")
    st.caption("Paste or dictate a movie review below to predict its sentiment mood and key contributing words.")

    col_left, col_right = st.columns([1.3, 1], gap="large")

    with col_left:
        st.markdown("**Quick Samples**")
        sample_cols = st.columns(len(SAMPLE_REVIEWS) + 1)
        for idx, (label, (title, body)) in enumerate(SAMPLE_REVIEWS.items()):
            sample_cols[idx].button(
                label,
                key=f"sample_{label}",
                use_container_width=True,
                on_click=_load_sample,
                args=(title, body),
            )
        sample_cols[-1].button(
            "Clear",
            key="clear_btn",
            use_container_width=True,
            on_click=_clear_editor,
        )

        movie_title = st.text_input(
            "MOVIE NAME",
            key="movie_title",
            placeholder="In the Mood for Love",
            max_chars=120,
        )
        review_text = st.text_area(
            "MOVIE REVIEW",
            key="review_text",
            height=220,
            max_chars=10000,
            placeholder="Write, paste, or use Voice Input for a film review...",
        )

        words = len(review_text.strip().split()) if review_text.strip() else 0
        st.caption(f"{words} words · {len(review_text)} / 10,000 chars")

        analyze_clicked = st.button("Analyze Review →", type="primary")
        render_voice_helper()

    with col_right:
        st.markdown("### Verdict")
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
                            "Movie Review": review_text.strip()[:140],
                            "Sentiment": res["sentiment"],
                            "Confidence (%)": res["confidence"],
                            "Latency (ms)": res["latency_ms"],
                        },
                    )
                except ValueError as exc:
                    st.error(str(exc))

        last = st.session_state.get("last_result")
        if not last:
            st.markdown(
                '<div class="cm-card"><strong>Awaiting review</strong><br/>'
                '<span style="color:#52525B;">Enter a film review on the left or pick a sample above to reveal its sentiment verdict.</span></div>',
                unsafe_allow_html=True,
            )
        else:
            css_cls = "verdict-pos" if last["sentiment"] == "POSITIVE" else "verdict-neg"
            st.markdown(
                f'<div class="cm-card">'
                f'<div style="font-size:0.85rem;color:#71717A;text-transform:uppercase;letter-spacing:0.06em;">{last["movie_title"]}</div>'
                f'<div class="{css_cls}">{last["sentiment"].title()} · {last["confidence"]:.2f}%</div>'
                f'</div>',
                unsafe_allow_html=True,
            )
            st.progress(last["positive_probability"] / 100.0)
            st.caption(
                f"Positive: **{last['positive_probability']:.2f}%** · "
                f"Negative: **{last['negative_probability']:.2f}%** · "
                f"Latency: **{last['latency_ms']:.2f} ms**"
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


def render_history() -> None:
    st.markdown("## Review History")
    hist = st.session_state.history
    if not hist:
        st.info("No reviews analyzed yet in this session. Go to **Analyze** to test a movie review.")
        return

    f1, f2, f3 = st.columns([2, 1, 1])
    search_q = f1.text_input("Search movie or review", placeholder="Search...", label_visibility="collapsed")
    sentiment_filter = f2.selectbox("Filter", ["All", "POSITIVE", "NEGATIVE"], label_visibility="collapsed")

    df_hist = pd.DataFrame(hist)
    if sentiment_filter != "All":
        df_hist = df_hist[df_hist["Sentiment"] == sentiment_filter]
    if search_q.strip():
        q = search_q.strip().lower()
        mask = (
            df_hist["Movie Name"].str.lower().str.contains(q, na=False)
            | df_hist["Movie Review"].str.lower().str.contains(q, na=False)
        )
        df_hist = df_hist[mask]

    csv_bytes = df_hist.to_csv(index=False).encode("utf-8")
    f3.download_button(
        "Export CSV",
        data=csv_bytes,
        file_name="cinemood_history.csv",
        mime="text/csv",
        use_container_width=True,
    )

    st.caption(f"Showing {len(df_hist)} of {len(hist)} reviews")
    st.dataframe(df_hist, use_container_width=True, hide_index=True)

    if st.button("Clear History"):
        st.session_state.history = []
        st.rerun()


def render_insights(metrics: dict[str, Any]) -> None:
    st.markdown("## Model Insights")
    tm = metrics.get("test_metrics", {})
    acc_pct = tm.get("accuracy", 0.0) * 100.0
    prec_pct = tm.get("precision", 0.0) * 100.0
    rec_pct = tm.get("recall", 0.0) * 100.0
    f1_pct = tm.get("f1_score", 0.0) * 100.0
    roc_auc = tm.get("roc_auc", 0.0)

    k1, k2, k3, k4, k5 = st.columns(5)
    k1.metric("Accuracy", f"{acc_pct:.2f}%")
    k2.metric("Precision", f"{prec_pct:.2f}%")
    k3.metric("Recall", f"{rec_pct:.2f}%")
    k4.metric("F1 Score", f"{f1_pct:.2f}%")
    k5.metric("ROC-AUC", f"{roc_auc:.4f}")

    st.markdown("### Training & Dataset Summary")
    bp = metrics.get("best_params", {})
    s1, s2, s3, s4 = st.columns(4)
    s1.metric("Dataset", ", ".join(metrics.get("datasets_used", ["imdb"])).upper())
    s2.metric("Train / Test Split", f"{metrics.get('train_size', 0):,} / {metrics.get('test_size', 0):,}")
    s3.metric("CV ROC-AUC", f"{metrics.get('cv_roc_auc', 0):.4f}")
    s4.metric("Regularization (C)", str(bp.get("C", "—")))

    c_left, c_right = st.columns(2, gap="large")
    with c_left:
        cm = metrics.get("confusion_matrix", {})
        if cm:
            st.markdown("### Confusion Matrix")
            cm_df = pd.DataFrame(
                [
                    {"Actual \\ Predicted": "Negative", "Pred Negative": cm.get("tn", 0), "Pred Positive": cm.get("fp", 0)},
                    {"Actual \\ Predicted": "Positive", "Pred Negative": cm.get("fn", 0), "Pred Positive": cm.get("tp", 0)},
                ]
            )
            st.dataframe(cm_df, use_container_width=True, hide_index=True)

    with c_right:
        per_cls = metrics.get("per_class", {})
        if per_cls:
            st.markdown("### Per-Class Performance")
            rows = []
            for label, vals in per_cls.items():
                rows.append(
                    {
                        "Class": label,
                        "Precision (%)": round(vals.get("precision", 0) * 100, 2),
                        "Recall (%)": round(vals.get("recall", 0) * 100, 2),
                        "F1 (%)": round(vals.get("f1_score", 0) * 100, 2),
                        "Support": vals.get("support", 0),
                    }
                )
            st.dataframe(pd.DataFrame(rows), use_container_width=True, hide_index=True)

    top_feats = metrics.get("top_features", [])
    if top_feats:
        st.markdown("### Top Weighted Features")
        pos_feats = [f for f in top_feats if f.get("weight", 0) >= 0]
        neg_feats = [f for f in top_feats if f.get("weight", 0) < 0]
        p_col, n_col = st.columns(2, gap="large")
        with p_col:
            st.markdown("**Strongest Positive Indicators**")
            st.dataframe(pd.DataFrame(pos_feats), use_container_width=True, hide_index=True)
        with n_col:
            st.markdown("**Strongest Negative Indicators**")
            st.dataframe(pd.DataFrame(neg_feats), use_container_width=True, hide_index=True)


def main() -> None:
    if "page" not in st.session_state:
        st.session_state.page = "Overview"
    if "history" not in st.session_state:
        st.session_state.history = []
    if "movie_title" not in st.session_state:
        st.session_state.movie_title = ""
    if "review_text" not in st.session_state:
        st.session_state.review_text = ""

    inject_styles()
    sentiment_pipeline, features, feature_names, coefs, metrics = load_artifacts()
    render_header()

    page = st.session_state.page
    if page == "Overview":
        render_overview(metrics)
    elif page == "Analyze":
        render_analyze(sentiment_pipeline, features, feature_names, coefs)
    elif page == "Review History":
        render_history()
    elif page == "Model Insights":
        render_insights(metrics)

    st.markdown(
        '<div class="cm-footer">'
        '<span>CineMood · Movie Review Sentiment Analysis · Powered by TF-IDF &amp; Logistic Regression</span>'
        '<span>3rd Year AUTO OPS (Q10)</span>'
        '</div>',
        unsafe_allow_html=True,
    )


if __name__ == "__main__":
    main()
