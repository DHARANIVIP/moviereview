export interface ExampleReviewPreset {
  movieTitle: string;
  label: string;
  tone: "positive" | "negative" | "mixed";
  reviewText: string;
}

export const EXAMPLE_REVIEWS: ExampleReviewPreset[] = [
  {
    movieTitle: "In the Mood for Love",
    label: "Rapturous praise",
    tone: "positive",
    reviewText:
      "Every corridor frame breathes with aching elegance. Wong Kar-wai transforms unspoken longing into pure visual poetry, carried by hypnotic cinematography, luminous color grading, and two unforgettable performances that stay etched in memory long after the final fade.",
  },
  {
    movieTitle: "Rebel Moon",
    label: "Sharp pan",
    tone: "negative",
    reviewText:
      "Beneath all the glossy slow-motion spectacle lies a hollow, derivative script devoid of soul. The characters feel paper-thin, the pacing drags mercilessly through predictable clichés, and the dialogue rings flat and uninspired from beginning to end.",
  },
  {
    movieTitle: "Anatomy of a Fall",
    label: "Layered critique",
    tone: "mixed",
    reviewText:
      "Though the middle stretch occasionally feels chilly and methodical, Sandra Hüller delivers a fearless, mesmerizing performance anchored by razor-sharp writing. The courtroom dissection of marriage becomes taut, gripping, and hauntingly authentic.",
  },
  {
    movieTitle: "Aftersun",
    label: "Poetic acclaim",
    tone: "positive",
    reviewText:
      "Charlotte Wells captures the fragile ache of childhood memory with astonishing tenderness. Subtle, devastating, and brilliantly edited, this quiet portrait leaves an indelible emotional impression without ever raising its voice.",
  },
];

export interface PipelineStage {
  id: string;
  step: string;
  title: string;
  shortLabel: string;
  description: string;
  exampleOutput: string;
  spec: string;
}

export const ML_PIPELINE_STAGES: PipelineStage[] = [
  {
    id: "input",
    step: "01",
    title: "Movie Review",
    shortLabel: "Raw Text",
    description:
      "Unstructured critic or audience review text ingested with optional film metadata.",
    exampleOutput: '"Not a single dull frame — truly unforgettable cinematography!"',
    spec: "UTF-8 string · 1–10,000 chars",
  },
  {
    id: "preprocess",
    step: "02",
    title: "Text Normalization",
    shortLabel: "Clean & Expand",
    description:
      "HTML/URL stripping, lowercasing, and contraction expansion strictly preserving negation words (not, no, never, n't).",
    exampleOutput: '"not a single dull frame truly unforgettable cinematography"',
    spec: "Negation-aware · Shared with training",
  },
  {
    id: "tfidf",
    step: "03",
    title: "TF-IDF FeatureUnion",
    shortLabel: "Vectorization",
    description:
      "Word n-grams (1–3) combined with character n-grams (3–4) using sublinear term-frequency scaling.",
    exampleOutput: "Sparse vector (1 × 55,000 features)",
    spec: "FeatureUnion(word, char_wb)",
  },
  {
    id: "logreg",
    step: "04",
    title: "Calibrated Logistic Regression",
    shortLabel: "Classification",
    description:
      "Supervised binary classifier tuned via StratifiedKFold GridSearchCV with Platt sigmoid calibration.",
    exampleOutput: "P(positive) = 0.942 · POSITIVE",
    spec: "Platt calibration · Linear attribution",
  },
];

