import type { ModelEvaluationMetrics } from "@/types/sentiment";

export const MOCK_MODEL_METRICS: ModelEvaluationMetrics = {
  modelName: "Logistic Regression (L2, C=1.0)",
  vectorizer: "TF-IDF (1–2 n-grams, 50k features)",
  datasetName: "IMDb-style Corpus Benchmark (Mock Split)",
  lastUpdated: "2026-12-30",
  isMockData: true,
  disclaimer:
    "Illustrative mock evaluation metrics for interface preview only. Live metrics will populate once the Python ML backend is connected.",
  accuracy: 89.4,
  precision: 88.9,
  recall: 90.1,
  f1Score: 89.5,
  rocAuc: 0.954,
  confusionMatrix: {
    truePositive: 4505,
    falseNegative: 495,
    falsePositive: 565,
    trueNegative: 4435,
  },
  rocCurve: [
    { fpr: 0.0, tpr: 0.0, threshold: 1.0 },
    { fpr: 0.012, tpr: 0.28, threshold: 0.92 },
    { fpr: 0.025, tpr: 0.49, threshold: 0.85 },
    { fpr: 0.044, tpr: 0.66, threshold: 0.78 },
    { fpr: 0.068, tpr: 0.78, threshold: 0.69 },
    { fpr: 0.092, tpr: 0.86, threshold: 0.58 },
    { fpr: 0.113, tpr: 0.901, threshold: 0.5 },
    { fpr: 0.16, tpr: 0.938, threshold: 0.41 },
    { fpr: 0.22, tpr: 0.962, threshold: 0.32 },
    { fpr: 0.31, tpr: 0.979, threshold: 0.23 },
    { fpr: 0.44, tpr: 0.991, threshold: 0.15 },
    { fpr: 0.62, tpr: 0.996, threshold: 0.08 },
    { fpr: 0.81, tpr: 0.999, threshold: 0.03 },
    { fpr: 1.0, tpr: 1.0, threshold: 0.0 },
  ],
  datasetDistribution: [
    {
      split: "Training",
      total: 35000,
      positive: 17500,
      negative: 17500,
      avgWordCount: 231,
    },
    {
      split: "Validation",
      total: 5000,
      positive: 2500,
      negative: 2500,
      avgWordCount: 229,
    },
    {
      split: "Testing",
      total: 10000,
      positive: 5000,
      negative: 5000,
      avgWordCount: 234,
    },
  ],
  splitComparison: [
    { metric: "Accuracy", training: 92.8, testing: 89.4 },
    { metric: "Precision", training: 92.3, testing: 88.9 },
    { metric: "Recall", training: 93.4, testing: 90.1 },
    { metric: "F1-Score", training: 92.8, testing: 89.5 },
    { metric: "ROC-AUC", training: 97.6, testing: 95.4 },
  ],
  topFeatures: [
    { term: "masterpiece", coefficient: 4.82, polarity: "positive", frequency: 1420 },
    { term: "excellent", coefficient: 4.35, polarity: "positive", frequency: 4860 },
    { term: "brilliant", coefficient: 3.91, polarity: "positive", frequency: 2110 },
    { term: "unforgettable", coefficient: 3.64, polarity: "positive", frequency: 890 },
    { term: "moving", coefficient: 3.28, polarity: "positive", frequency: 1740 },
    { term: "wonderful", coefficient: 3.12, polarity: "positive", frequency: 3290 },
    { term: "worst", coefficient: -5.14, polarity: "negative", frequency: 3980 },
    { term: "boring", coefficient: -4.46, polarity: "negative", frequency: 2940 },
    { term: "lifeless", coefficient: -4.18, polarity: "negative", frequency: 612 },
    { term: "forgettable", coefficient: -3.89, polarity: "negative", frequency: 940 },
    { term: "awful", coefficient: -3.72, polarity: "negative", frequency: 2410 },
    { term: "tedious", coefficient: -3.41, polarity: "negative", frequency: 730 },
  ],
};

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
    spec: "UTF-8 string · 10–5,000 chars",
  },
  {
    id: "preprocess",
    step: "02",
    title: "Text Preprocessing",
    shortLabel: "Clean & Tokenize",
    description:
      "Lowercasing, HTML tag stripping, punctuation normalization, stopword handling (retaining negators), and lemmatization.",
    exampleOutput: '["not", "single", "dull", "frame", "truly", "unforgettable", "cinematography"]',
    spec: "Regex + Lemmatizer · Negation-aware",
  },
  {
    id: "tfidf",
    step: "03",
    title: "TF-IDF",
    shortLabel: "Vectorization",
    description:
      "Weighted term-frequency inverse-document-frequency matrix capturing both unigrams and contextual bigrams.",
    exampleOutput: "Sparse vector x ∈ ℝ⁵⁰⁰⁰⁰ (e.g., 'not dull': +0.34, 'unforgettable': +0.48)",
    spec: "ngram_range=(1,2) · sublinear_tf=True",
  },
  {
    id: "logreg",
    step: "04",
    title: "Logistic Regression",
    shortLabel: "Linear Classifier",
    description:
      "L2-regularized probabilistic classifier computing the log-odds score z = wᵀx + b and mapping via sigmoid σ(z).",
    exampleOutput: "z = +2.41 → P(positive) = σ(2.41) = 0.918",
    spec: "penalty='l2' · C=1.0 · solver='lbfgs'",
  },
  {
    id: "output",
    step: "05",
    title: "Sentiment Prediction",
    shortLabel: "Calibrated Output",
    description:
      "Binary polarity classification with calibrated probability distribution and top weighted lexical contributors.",
    exampleOutput: "POSITIVE · 91.8% confidence · Top driver: 'unforgettable'",
    spec: "Threshold = 0.50 · JSON payload",
  },
];
