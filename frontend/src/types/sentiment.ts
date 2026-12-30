export type SentimentLabel = "positive" | "negative";

export type PredictionSource = "mock" | "api";

export interface InfluentialWord {
  word: string;
  weight: number;
  polarity: SentimentLabel;
  occurrences: number;
}

export interface SentimentResult {
  sentiment: SentimentLabel;
  confidence: number; // 0 - 100
  positiveProbability: number; // 0 - 100
  negativeProbability: number; // 0 - 100
  influentialWords: InfluentialWord[];
  source: PredictionSource;
  modelVersion: string;
  latencyMs: number;
  disclaimer: string;
}

export interface ReviewRecord {
  id: string;
  movieTitle: string;
  director?: string;
  year?: number;
  reviewText: string;
  sentiment: SentimentLabel;
  confidence: number; // 0 - 100
  positiveProbability: number; // 0 - 100
  negativeProbability: number; // 0 - 100
  influentialWords: InfluentialWord[];
  analyzedAt: string; // ISO string
  source: PredictionSource;
  batchId?: string;
}

export interface AnalyzeReviewRequest {
  movieTitle: string;
  reviewText: string;
}

export interface BulkReviewInput {
  id: string;
  movieTitle: string;
  reviewText: string;
  year?: number;
}

export interface BulkAnalysisItem extends BulkReviewInput {
  status: "pending" | "processing" | "done" | "error";
  result?: SentimentResult;
  error?: string;
}

export interface TrendPoint {
  date: string;
  label: string;
  positive: number;
  negative: number;
  total: number;
  positiveRate: number;
}

export interface MovieComparisonPoint {
  movieTitle: string;
  shortTitle: string;
  positive: number;
  negative: number;
  total: number;
  avgConfidence: number;
  sentimentScore: number; // -100 to 100
}

export interface ConfusionMatrixData {
  truePositive: number;
  falseNegative: number;
  falsePositive: number;
  trueNegative: number;
}

export interface RocPoint {
  fpr: number;
  tpr: number;
  threshold: number;
}

export interface FeatureWeight {
  term: string;
  coefficient: number;
  polarity: SentimentLabel;
  frequency: number;
}

export interface ModelEvaluationMetrics {
  modelName: string;
  vectorizer: string;
  datasetName: string;
  lastUpdated: string;
  isMockData: true;
  disclaimer: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  rocAuc: number;
  confusionMatrix: ConfusionMatrixData;
  rocCurve: RocPoint[];
  datasetDistribution: {
    split: "Training" | "Validation" | "Testing";
    total: number;
    positive: number;
    negative: number;
    avgWordCount: number;
  }[];
  splitComparison: {
    metric: string;
    training: number;
    testing: number;
  }[];
  topFeatures: FeatureWeight[];
}

export interface AppPreferences {
  autoSaveToHistory: boolean;
  defaultHistoryView: "timeline" | "table";
  showConfidenceBands: boolean;
  compactDensity: boolean;
}
