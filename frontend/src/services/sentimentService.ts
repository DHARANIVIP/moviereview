import { apiRequest } from "@/services/api";
import type {
  AnalyzeReviewRequest,
  ModelEvaluationMetrics,
  SentimentResult,
} from "@/types/sentiment";

export async function analyzeReview(
  payload: AnalyzeReviewRequest
): Promise<SentimentResult> {
  const remote = await apiRequest<Partial<SentimentResult>>("/predict", {
    method: "POST",
    body: JSON.stringify({
      movie_title: payload.movieTitle,
      review: payload.reviewText,
    }),
  });

  const sentiment = remote.sentiment === "negative" ? "negative" : "positive";
  const positiveProbability = Number(
    remote.positiveProbability ?? (sentiment === "positive" ? 50 : 50)
  );
  const negativeProbability = Number(
    remote.negativeProbability ?? (100 - positiveProbability)
  );

  return {
    sentiment,
    confidence: Number(
      remote.confidence ??
        (sentiment === "positive" ? positiveProbability : negativeProbability)
    ),
    positiveProbability,
    negativeProbability,
    influentialWords: remote.influentialWords ?? [],
    source: "api",
    modelVersion: remote.modelVersion ?? "q10-tfidf-logreg-v1.0",
    latencyMs: remote.latencyMs ?? 0,
    disclaimer: "Live prediction from FastAPI Logistic Regression backend.",
  };
}

export async function fetchModelMetrics(): Promise<ModelEvaluationMetrics> {
  return await apiRequest<ModelEvaluationMetrics>("/metrics");
}
