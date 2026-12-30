"""CineMood — Q10 Movie Review Mood (Production Streamlit Web App)."""

from __future__ import annotations

import base64
import html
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
          /* Hide default Streamlit chrome for a clean website feel */
          #MainMenu, footer, [data-testid="stToolbar"], [data-testid="stDecoration"], [data-testid="stStatusWidget"] {
            display: none !important;
          }
          header[data-testid="stHeader"] {
            background: transparent !important;
            height: 0 !important;
          }

          .stApp {
            background-color: #F5F3EE;
            color: #18181B;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          }
          .block-container {
            padding-top: 1.1rem !important;
            padding-bottom: 2.5rem !important;
            max-width: 1180px !important;
          }
          h1, h2, h3, .cm-serif {
            font-family: Georgia, "Playfair Display", serif !important;
            color: #18181B;
            letter-spacing: -0.015em;
          }

          /* Editorial Tabs Navbar */
          div[data-testid="stTabs"] button[role="tab"] {
            font-size: 0.96rem !important;
            font-weight: 500 !important;
            color: #52525B !important;
            padding: 0.5rem 0.9rem !important;
          }
          div[data-testid="stTabs"] button[role="tab"][aria-selected="true"] {
            color: #18181B !important;
            font-weight: 600 !important;
          }

          /* Overview Cinema Hero */
          .cm-hero {
            position: relative;
            border-radius: 6px;
            overflow: hidden;
            padding: 3.4rem 2.8rem;
            color: #F5F5F5;
            background-color: #0E1012;
            background-size: cover;
            background-position: center;
            border: 1px solid #27272A;
            margin-bottom: 1.25rem;
          }
          .cm-hero h1 {
            color: #F5F5F5 !important;
            font-size: 3.1rem;
            line-height: 1.06;
            margin: 0 0 0.85rem 0;
          }
          .cm-hero p {
            color: #E4E4E7;
            font-size: 1.12rem;
            max-width: 540px;
            margin: 0;
            line-height: 1.55;
          }

          /* KPI & Content Cards */
          .cm-kpi {
            background: #FFFFFF;
            border: 1px solid #E4E0D7;
            border-top: 3px solid #EAB54A;
            border-radius: 5px;
            padding: 1.15rem 1.25rem;
          }
          .cm-kpi-label {
            font-size: 0.76rem;
            text-transform: uppercase;
            letter-spacing: 0.07em;
            color: #71717A;
            font-weight: 600;
          }
          .cm-kpi-val {
            font-family: Georgia, serif;
            font-size: 2.05rem;
            font-weight: 700;
            color: #18181B;
            margin: 0.25rem 0;
            line-height: 1.1;
          }
          .cm-kpi-sub {
            font-size: 0.82rem;
            color: #52525B;
          }
          .cm-card {
            background: #FFFFFF;
            border: 1px solid #E4E0D7;
            border-radius: 5px;
            padding: 1.45rem 1.5rem;
          }
          .cm-eyebrow {
            font-size: 0.74rem;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: #71717A;
            font-weight: 600;
          }

          /* Inputs */
          .stTextInput input, .stTextArea textarea {
            background-color: #FFFFFF !important;
            color: #18181B !important;
            border: 1px solid #DDD8CE !important;
            border-radius: 4px !important;
          }
          .stTextInput input:focus, .stTextArea textarea:focus {
            border-color: #D99B26 !important;
            box-shadow: 0 0 0 1px #D99B26 !important;
          }

          /* Verdict & Token Chips */
          .verdict-pos {
            color: #1F6E56;
            font-size: 2.2rem;
            font-weight: 700;
            font-family: Georgia, serif;
            margin: 0.2rem 0 0.45rem 0;
          }
          .verdict-neg {
            color: #B03030;
            font-size: 2.2rem;
            font-weight: 700;
            font-family: Georgia, serif;
            margin: 0.2rem 0 0.45rem 0;
          }
          .token-pos {
            display: inline-block;
            margin: 3px 4px 3px 0;
            padding: 4px 10px;
            border-radius: 3px;
            background: rgba(31, 110, 86, 0.10);
            color: #1F6E56;
            border: 1px solid rgba(31, 110, 86, 0.25);
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 12.5px;
          }
          .token-neg {
            display: inline-block;
            margin: 3px 4px 3px 0;
            padding: 4px 10px;
            border-radius: 3px;
            background: rgba(176, 48, 48, 0.10);
            color: #B03030;
            border: 1px solid rgba(176, 48, 48, 0.25);
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 12.5px;
          }

          /* Gold Primary Buttons */
          div.stButton > button[kind="primary"] {
            background-color: #EAB54A;
            color: #151719;
            border: 1px solid #D99B26;
            font-weight: 600;
            border-radius: 4px;
          }
          div.stButton > button[kind="primary"]:hover {
            background-color: #F5C518;
            color: #151719;
          }
          div.stButton > button[kind="secondary"] {
            background-color: #FFFFFF;
            color: #18181B;
            border: 1px solid #DDD8CE;
            border-radius: 4px;
          }

          .cm-footer {
            margin-top: 2.5rem;
            padding-top: 1rem;
            border-top: 1px solid #E4E0D7;
            color: #71717A;
            font-size: 0.84rem;
            display: flex;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 0.5rem;
          }
        </style>
        """,
        unsafe_allow_html=True,
    )


def _load_sample(title: str, body: str) -> None:
    st.session_state.movie_title = title
    st.session_state.review_text = body


def _clear_editor() -> None:
    st.session_state.movie_title = ""
    st.session_state.review_text = ""
    st.session_state.last_result = None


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
          <p style="margin-top:1rem;font-size:0.95rem;color:#EAB54A;font-weight:600;">Select the <em>Analyze</em> tab above to test a movie review →</p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    st.markdown("<div style='height:0.6rem;'></div>", unsafe_allow_html=True)
    k1, k2, k3, k4 = st.columns(4)
    k1.markdown(
        f'<div class="cm-kpi" style="border-top-color:#71717A;"><div class="cm-kpi-label">Total Reviews</div>'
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
        f'<div class="cm-kpi" style="border-top-color:#EAB54A;"><div class="cm-kpi-label">Model Accuracy</div>'
        f'<div class="cm-kpi-val">{acc_pct:.2f}%</div>'
        f'<div class="cm-kpi-sub">Holdout test set ({metrics.get("test_size", 0):,} reviews)</div></div>',
        unsafe_allow_html=True,
    )


def render_voice_input() -> None:
    components.html(
        """
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #F5F3EE; display: flex; flex-direction: column; gap: 6px; padding: 2px 0;">
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
            <button id="micBtn" type="button" style="padding: 7px 14px; border-radius: 4px; border: 1px solid #DDD8CE; background: #FFFFFF; color: #18181B; font-size: 14px; font-weight: 500; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">
              🎙️ Voice Input
            </button>
            <span id="status" style="font-size: 13px; color: #52525B;">Click Voice Input and speak (Chrome / Edge)</span>
          </div>
          <div id="livePreview" style="display: none; font-size: 12.5px; color: #3F3F46; background: #FFFFFF; border: 1px dashed #D4CFC5; border-radius: 4px; padding: 6px 10px; align-items: center; justify-content: space-between; gap: 8px;">
            <span id="previewText" style="flex:1;"></span>
            <button id="copyBtn" type="button" style="padding: 3px 9px; border-radius: 3px; border: 1px solid #DDD8CE; background: #F5F3EE; color: #18181B; font-size: 12px; cursor: pointer;">Copy</button>
          </div>
        </div>
        <script>
          const ParentWin = (() => {
            try {
              if (window.parent && window.parent.document) return window.parent;
            } catch (e) {}
            return window;
          })();

          const SpeechRec =
            ParentWin.SpeechRecognition ||
            ParentWin.webkitSpeechRecognition ||
            window.SpeechRecognition ||
            window.webkitSpeechRecognition;

          const micBtn = document.getElementById("micBtn");
          const statusEl = document.getElementById("status");
          const livePreview = document.getElementById("livePreview");
          const previewText = document.getElementById("previewText");
          const copyBtn = document.getElementById("copyBtn");
          let rec = null;
          let listening = false;
          let baseText = "";
          let finalTranscript = "";
          let gotResult = false;

          function getReviewTextarea() {
            try {
              const doc = ParentWin.document;
              return (
                doc.querySelector('textarea[aria-label="MOVIE REVIEW"]') ||
                doc.querySelector("textarea")
              );
            } catch (e) {
              return null;
            }
          }

          function writeToTextarea(text, commit) {
            const ta = getReviewTextarea();
            if (!ta) return false;
            const proto = ParentWin.HTMLTextAreaElement.prototype;
            const setter = Object.getOwnPropertyDescriptor(proto, "value").set;
            const prev = ta.value;
            if (commit) ta.focus();
            setter.call(ta, text);
            if (ta._valueTracker) {
              ta._valueTracker.setValue(prev);
            }
            ta.dispatchEvent(new ParentWin.Event("input", { bubbles: true }));
            if (commit) {
              ta.dispatchEvent(new ParentWin.Event("change", { bubbles: true }));
              ta.blur();
            }
            return true;
          }

          function setIdleUI(msg, isError) {
            listening = false;
            micBtn.textContent = "🎙️ Voice Input";
            micBtn.style.background = "#FFFFFF";
            micBtn.style.borderColor = "#DDD8CE";
            micBtn.style.color = "#18181B";
            statusEl.textContent = msg;
            statusEl.style.color = isError ? "#B03030" : "#52525B";
          }

          copyBtn.onclick = async () => {
            if (!finalTranscript) return;
            await navigator.clipboard.writeText(finalTranscript);
            statusEl.textContent = "Copied! Paste into Movie Review (Ctrl+V).";
          };

          if (!SpeechRec) {
            micBtn.disabled = true;
            micBtn.style.opacity = "0.55";
            micBtn.style.cursor = "not-allowed";
            statusEl.textContent = "Voice Input requires Chrome or Edge (or press Win + H on Windows).";
            statusEl.style.color = "#B03030";
          } else {
            rec = new SpeechRec();
            rec.continuous = true;
            rec.interimResults = true;
            rec.lang = "en-US";

            rec.onspeechstart = () => {
              if (!gotResult) {
                statusEl.textContent = "Speech detected — waiting for transcript (or press Win + H in box)...";
              }
            };

            rec.onresult = (e) => {
              gotResult = true;
              let interim = "";
              for (let i = e.resultIndex; i < e.results.length; i++) {
                const piece = e.results[i][0].transcript;
                if (e.results[i].isFinal) {
                  finalTranscript += (finalTranscript ? " " : "") + piece.trim();
                } else {
                  interim += piece;
                }
              }
              const spoken = (finalTranscript + (interim ? " " + interim : "")).trim();
              const combined = baseText && spoken ? baseText + " " + spoken : baseText || spoken;
              const wrote = writeToTextarea(combined, false);
              livePreview.style.display = "flex";
              previewText.textContent = spoken ? "Heard: " + spoken : "Listening...";
              statusEl.textContent = wrote
                ? "Listening — typing into Movie Review..."
                : "Listening — click Copy if not shown in box";
            };

            rec.onerror = (e) => {
              if (e.error === "not-allowed" || e.error === "service-not-allowed") {
                setIdleUI("Microphone permission denied. Allow mic in browser address bar.", true);
              } else if (e.error === "no-speech") {
                setIdleUI("No speech detected. Check your Windows mic or press Win + H in the box.", false);
              } else if (e.error === "network") {
                setIdleUI("Browser speech service blocked/offline. Click inside Movie Review and press Win + H.", true);
              } else {
                setIdleUI("Mic error: " + e.error + " (you can also press Win + H in the box)", true);
              }
            };

            rec.onend = () => {
              if (listening) {
                const combined = baseText && finalTranscript
                  ? baseText + " " + finalTranscript
                  : baseText || finalTranscript;
                if (combined) writeToTextarea(combined.trim(), true);
                setIdleUI(
                  gotResult
                    ? "Voice input added. Click Analyze Review →"
                    : "No transcript returned by browser. Click inside Movie Review and press Win + H.",
                  !gotResult
                );
              }
            };
          }

          micBtn.onclick = () => {
            if (!rec) return;
            if (!listening) {
              const ta = getReviewTextarea();
              baseText = ta ? ta.value.trim() : "";
              finalTranscript = "";
              gotResult = false;
              listening = true;
              livePreview.style.display = "none";
              micBtn.textContent = "🔴 Stop Voice";
              micBtn.style.background = "rgba(176, 48, 48, 0.08)";
              micBtn.style.borderColor = "#B03030";
              micBtn.style.color = "#B03030";
              statusEl.textContent = "Listening — speak now...";
              statusEl.style.color = "#B03030";
              try {
                rec.start();
              } catch (err) {
                setIdleUI("Could not start microphone: " + err.message, true);
              }
            } else {
              const combined = baseText && finalTranscript
                ? baseText + " " + finalTranscript
                : baseText || finalTranscript;
              listening = false;
              rec.stop();
              if (combined) writeToTextarea(combined.trim(), true);
              setIdleUI(
                gotResult
                  ? "Voice input added. Click Analyze Review →"
                  : "No transcript returned. Click inside Movie Review and press Win + H.",
                !gotResult
              );
            }
          };
        </script>
        """,
        height=92,
    )


def render_analyze(
    sentiment_pipeline: Any,
    features: Any,
    feature_names: np.ndarray,
    coefs: np.ndarray,
) -> None:
    st.markdown("<h2 style='margin-bottom:0.2rem;'>Review Analyzer</h2>", unsafe_allow_html=True)
    st.caption("Paste or dictate a movie review to predict its sentiment verdict and key contributing words.")

    col_left, col_right = st.columns([1.25, 1], gap="large")

    with col_left:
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

        render_voice_input()

        b_col1, b_col2, _ = st.columns([1.3, 0.8, 1.5])
        analyze_clicked = b_col1.button("Analyze Review →", type="primary", use_container_width=True)
        b_col2.button("Clear", key="clear_btn", use_container_width=True, on_click=_clear_editor)

        st.markdown("<div class='cm-eyebrow' style='margin-top:0.85rem;margin-bottom:0.4rem;'>Sample Reviews</div>", unsafe_allow_html=True)
        sample_cols = st.columns(len(SAMPLE_REVIEWS))
        for idx, (label, (title, body)) in enumerate(SAMPLE_REVIEWS.items()):
            sample_cols[idx].button(
                label,
                key=f"sample_{label}",
                use_container_width=True,
                on_click=_load_sample,
                args=(title, body),
            )

    with col_right:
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
                """
                <div class="cm-card">
                  <div class="cm-eyebrow">VERDICT</div>
                  <h3 style="margin:0.4rem 0 0.5rem 0;color:#71717A;">Awaiting review</h3>
                  <p style="color:#52525B;margin:0;font-size:0.94rem;">
                    Enter a film review on the left or pick a sample below the editor to reveal its sentiment verdict.
                  </p>
                </div>
                """,
                unsafe_allow_html=True,
            )
        else:
            css_cls = "verdict-pos" if last["sentiment"] == "POSITIVE" else "verdict-neg"
            safe_title = html.escape(last["movie_title"])
            st.markdown(
                f"""
                <div class="cm-card">
                  <div class="cm-eyebrow">VERDICT · {safe_title}</div>
                  <div class="{css_cls}">{last["sentiment"].title()} · {last["confidence"]:.2f}%</div>
                  <div style="font-size:0.86rem;color:#52525B;">
                    Positive: <strong>{last["positive_probability"]:.2f}%</strong> &nbsp;·&nbsp;
                    Negative: <strong>{last["negative_probability"]:.2f}%</strong> &nbsp;·&nbsp;
                    Latency: <strong>{last["latency_ms"]:.2f} ms</strong>
                  </div>
                </div>
                """,
                unsafe_allow_html=True,
            )
            st.progress(last["positive_probability"] / 100.0)

            st.markdown("<div class='cm-eyebrow' style='margin-top:0.8rem;margin-bottom:0.35rem;'>Key Contributing Words</div>", unsafe_allow_html=True)
            if last["top_contributors"]:
                chips = []
                for item in last["top_contributors"]:
                    cls = "token-pos" if item["weight"] >= 0 else "token-neg"
                    sign = "+" if item["weight"] > 0 else ""
                    tok = html.escape(item["token"])
                    chips.append(f'<span class="{cls}">{tok} ({sign}{item["weight"]:.2f})</span>')
                st.markdown(" ".join(chips), unsafe_allow_html=True)
            else:
                st.caption("No standout keywords detected.")


def render_history() -> None:
    st.markdown("<h2 style='margin-bottom:0.2rem;'>Review History</h2>", unsafe_allow_html=True)
    hist = st.session_state.history
    if not hist:
        st.info("No reviews analyzed yet in this session. Open **Analyze** to test a movie review.")
        return

    f1, f2, f3 = st.columns([2, 1, 1])
    search_q = f1.text_input("Search", placeholder="Search movie or review...", label_visibility="collapsed")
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
    st.markdown("<h2 style='margin-bottom:0.2rem;'>Model Insights</h2>", unsafe_allow_html=True)
    st.caption("Evaluation metrics on the held-out IMDB test split (9,916 deduplicated reviews).")

    tm = metrics.get("test_metrics", {})
    acc_pct = tm.get("accuracy", 0.0) * 100.0
    prec_pct = tm.get("precision", 0.0) * 100.0
    rec_pct = tm.get("recall", 0.0) * 100.0
    f1_pct = tm.get("f1_score", 0.0) * 100.0
    roc_auc = tm.get("roc_auc", 0.0)

    k1, k2, k3, k4, k5 = st.columns(5)
    for col, label, val in [
        (k1, "Accuracy", f"{acc_pct:.2f}%"),
        (k2, "Precision", f"{prec_pct:.2f}%"),
        (k3, "Recall", f"{rec_pct:.2f}%"),
        (k4, "F1 Score", f"{f1_pct:.2f}%"),
        (k5, "ROC-AUC", f"{roc_auc:.4f}"),
    ]:
        col.markdown(
            f'<div class="cm-kpi"><div class="cm-kpi-label">{label}</div>'
            f'<div class="cm-kpi-val" style="font-size:1.7rem;">{val}</div></div>',
            unsafe_allow_html=True,
        )

    st.markdown("<div style='height:1rem;'></div>", unsafe_allow_html=True)
    bp = metrics.get("best_params", {})
    st.markdown(
        f"""
        <div class="cm-card" style="margin-bottom:1.1rem;">
          <div class="cm-eyebrow">Training &amp; Dataset Summary</div>
          <p style="margin:0.45rem 0 0 0;color:#27272A;font-size:0.95rem;">
            <strong>Algorithm:</strong> {html.escape(str(metrics.get("algorithm", "LogisticRegression")))} &nbsp;·&nbsp;
            <strong>Dataset:</strong> {", ".join(metrics.get("datasets_used", ["imdb"])).upper()} &nbsp;·&nbsp;
            <strong>Train / Test:</strong> {metrics.get("train_size", 0):,} / {metrics.get("test_size", 0):,} &nbsp;·&nbsp;
            <strong>CV ROC-AUC:</strong> {metrics.get("cv_roc_auc", 0):.4f} &nbsp;·&nbsp;
            <strong>C:</strong> {bp.get("C", "—")}
          </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    c_left, c_right = st.columns(2, gap="large")
    with c_left:
        cm = metrics.get("confusion_matrix", {})
        if cm:
            st.markdown("#### Confusion Matrix")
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
            st.markdown("#### Per-Class Performance")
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
        st.markdown("#### Top Weighted Features")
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
    if "history" not in st.session_state:
        st.session_state.history = []
    if "movie_title" not in st.session_state:
        st.session_state.movie_title = ""
    if "review_text" not in st.session_state:
        st.session_state.review_text = ""

    inject_styles()
    sentiment_pipeline, features, feature_names, coefs, metrics = load_artifacts()

    st.markdown(
        '<div style="font-family:Georgia,serif;font-size:1.55rem;font-weight:700;color:#18181B;margin-bottom:0.35rem;">🎬 CineMood</div>',
        unsafe_allow_html=True,
    )

    tab_overview, tab_analyze, tab_history, tab_insights = st.tabs(PAGES)
    with tab_overview:
        render_overview(metrics)
    with tab_analyze:
        render_analyze(sentiment_pipeline, features, feature_names, coefs)
    with tab_history:
        render_history()
    with tab_insights:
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
