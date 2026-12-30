"""Shared text normalization utilities to prevent training-serving skew."""

from __future__ import annotations

import html
import re

HTML_TAG_RE = re.compile(r"<[^>]+>")
URL_RE = re.compile(r"https?://\S+|www\.\S+", flags=re.IGNORECASE)
NON_ALPHA_RE = re.compile(r"[^a-z\s]")
MULTISPACE_RE = re.compile(r"\s+")

# Order matters: expand explicit contractions before generic n't fallback.
_CONTRACTION_RULES: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"\bcan['’]t\b"), "cannot"),
    (re.compile(r"\bwon['’]t\b"), "will not"),
    (re.compile(r"\bi['’]m\b"), "i am"),
    (re.compile(r"\bit['’]s\b"), "it is"),
    (re.compile(r"\bdidn['’]t\b"), "did not"),
    (re.compile(r"\bdoesn['’]t\b"), "does not"),
    (re.compile(r"\bdon['’]t\b"), "do not"),
    (re.compile(r"\bwasn['’]t\b"), "was not"),
    (re.compile(r"\bweren['’]t\b"), "were not"),
    (re.compile(r"\bisn['’]t\b"), "is not"),
    (re.compile(r"\baren['’]t\b"), "are not"),
    (re.compile(r"n['’]t\b"), " not"),
)


def normalize_text(text: str) -> str:
    """Normalize a raw movie review while strictly preserving negation words.

    Steps:
      1. Unescape HTML entities, strip HTML tags and URLs.
      2. Lowercase text.
      3. Expand contractions (preserving negation cues like "not", "cannot").
      4. Remove non-alphabetic characters and collapse whitespace.
    """
    cleaned = html.unescape(text)
    cleaned = HTML_TAG_RE.sub(" ", cleaned)
    cleaned = URL_RE.sub(" ", cleaned)
    cleaned = cleaned.lower()

    for pattern, replacement in _CONTRACTION_RULES:
        cleaned = pattern.sub(replacement, cleaned)

    cleaned = NON_ALPHA_RE.sub(" ", cleaned)
    cleaned = MULTISPACE_RE.sub(" ", cleaned).strip()
    return cleaned


def clean_review_text(text: str) -> str:
    """Backward-compatible alias for normalize_text."""
    return normalize_text(text)


def normalize_for_dedup(text: str) -> str:
    """Canonical lowercase representation used for two-stage deduplication."""
    return normalize_text(text)
