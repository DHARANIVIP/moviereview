"""Multi-dataset ingestion, normalization, and zero-leakage deduplication.

Reads local datasets placed in backend/data/raw/ first (CSV or Parquet).
If backend/data/raw/ is empty, downloads from Hugging Face Hub (no API key required):
  1. stanfordnlp/imdb                           (long-form movie reviews, ~50K)
  2. cornell-movie-review-data/rotten_tomatoes  (short critic reviews, ~10.6K)
  3. stanfordnlp/sst2                           (phrase-level movie sentiment, ~68K)

Outputs:
  backend/data/processed/cleaned_reviews.csv  columns: [review, normalized_review, label, source]
"""

from __future__ import annotations

import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from text_utils import normalize_text

RAW_DIR = ROOT / "data" / "raw"
PROCESSED_DIR = ROOT / "data" / "processed"
OUTPUT_CSV = PROCESSED_DIR / "cleaned_reviews.csv"

TEXT_CANDIDATES = ("review", "text", "sentence", "comment", "content")
LABEL_CANDIDATES = ("sentiment", "label", "target", "polarity")


def _coerce_label(series: pd.Series) -> pd.Series:
    def parse(val: object) -> int | None:
        if pd.isna(val):
            return None
        s = str(val).strip().lower()
        if s in {"1", "positive", "pos", "true"}:
            return 1
        if s in {"0", "negative", "neg", "false"}:
            return 0
        return None

    return series.map(parse)


def _load_local_raw_files() -> pd.DataFrame | None:
    files = sorted(list(RAW_DIR.glob("*.csv")) + list(RAW_DIR.glob("*.parquet")))
    if not files:
        return None

    frames: list[pd.DataFrame] = []
    for path in files:
        print(f"Reading local dataset: {path.name} ...")
        df = pd.read_parquet(path) if path.suffix.lower() == ".parquet" else pd.read_csv(path)
        cols_lower = {c.lower(): c for c in df.columns}

        text_col = next((cols_lower[c] for c in TEXT_CANDIDATES if c in cols_lower), None)
        label_col = next((cols_lower[c] for c in LABEL_CANDIDATES if c in cols_lower), None)
        if text_col is None or label_col is None:
            print(f"  Skipping {path.name}: could not find text/label columns in {list(df.columns)}")
            continue

        source_name = path.stem.lower().replace(" ", "_")
        if "imdb" in source_name:
            source_name = "imdb"
        elif "rotten" in source_name or "rt" in source_name:
            source_name = "rotten_tomatoes"
        elif "sst" in source_name:
            source_name = "sst2"

        part = pd.DataFrame(
            {
                "review": df[text_col].astype(str),
                "label": _coerce_label(df[label_col]),
                "source": source_name,
            }
        ).dropna(subset=["label"])
        part["label"] = part["label"].astype(int)
        frames.append(part)

    if not frames:
        return None
    return pd.concat(frames, ignore_index=True)


def _load_parquet_from_hf(
    repo_id: str,
    files: list[str],
    text_col: str,
    label_col: str,
    source_name: str,
) -> pd.DataFrame:
    from huggingface_hub import hf_hub_download

    frames: list[pd.DataFrame] = []
    for filename in files:
        print(f"Downloading {repo_id} :: {filename} ...")
        local_path = hf_hub_download(repo_id=repo_id, filename=filename, repo_type="dataset")
        part = pd.read_parquet(local_path, columns=[text_col, label_col])
        part = part.rename(columns={text_col: "review", label_col: "label"})
        part["review"] = part["review"].astype(str)
        part["label"] = part["label"].astype(int)
        part["source"] = source_name
        frames.append(part)
    return pd.concat(frames, ignore_index=True)


def _load_all_datasets() -> pd.DataFrame:
    local_df = _load_local_raw_files()
    if local_df is not None and not local_df.empty:
        return local_df

    imdb = _load_parquet_from_hf(
        repo_id="stanfordnlp/imdb",
        files=["plain_text/train-00000-of-00001.parquet", "plain_text/test-00000-of-00001.parquet"],
        text_col="text",
        label_col="label",
        source_name="imdb",
    )
    rt = _load_parquet_from_hf(
        repo_id="cornell-movie-review-data/rotten_tomatoes",
        files=["train.parquet", "validation.parquet", "test.parquet"],
        text_col="text",
        label_col="label",
        source_name="rotten_tomatoes",
    )
    sst2 = _load_parquet_from_hf(
        repo_id="stanfordnlp/sst2",
        files=["data/train-00000-of-00001.parquet", "data/validation-00000-of-00001.parquet"],
        text_col="sentence",
        label_col="label",
        source_name="sst2",
    )
    combined = pd.concat([imdb, rt, sst2], ignore_index=True)
    combined = combined[combined["label"].isin([0, 1])].copy()
    return combined


def main() -> None:
    df = _load_all_datasets()
    initial_count = len(df)
    print(f"\nLoaded {initial_count:,} raw rows across {df['source'].nunique()} dataset(s).")
    print(df["source"].value_counts().to_string())

    # Stage 1: Exact raw duplicates
    df = df.drop_duplicates(subset=["review"]).copy()
    after_exact = len(df)
    print(f"\nAfter exact raw deduplication: {after_exact:,} (removed {initial_count - after_exact:,})")

    # Stage 2: Normalize via shared backend/text_utils.py (preserves negations)
    print("Normalizing text with text_utils.normalize_text ...")
    df["normalized_review"] = df["review"].astype(str).map(normalize_text)
    df = df[df["normalized_review"].str.len() > 0].copy()
    print(f"After dropping empty normalized rows: {len(df):,}")

    # Drop conflicting labels (same normalized text carrying both 0 and 1)
    label_nunique = df.groupby("normalized_review")["label"].transform("nunique")
    conflict_count = int((label_nunique > 1).sum())
    df = df[label_nunique == 1].copy()
    print(f"Dropped conflicting-label rows: {conflict_count:,} (remaining: {len(df):,})")

    # Drop normalized duplicates (prefer imdb > rotten_tomatoes > sst2 on ties)
    source_rank = {"imdb": 0, "rotten_tomatoes": 1, "sst2": 2}
    df["_rank"] = df["source"].map(source_rank).fillna(99)
    df = df.sort_values("_rank").drop_duplicates(subset=["normalized_review"]).drop(columns=["_rank"])
    df = df.reset_index(drop=True)

    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    df[["review", "normalized_review", "label", "source"]].to_csv(OUTPUT_CSV, index=False)

    print(f"\nSaved {len(df):,} clean unique rows to {OUTPUT_CSV}")
    print("\nBreakdown by source & label:")
    print(pd.crosstab(df["source"], df["label"], margins=True).to_string())


if __name__ == "__main__":
    main()
