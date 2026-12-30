"use client";

import { useCallback, useState } from "react";
import { analyzeReview } from "@/services/sentimentService";
import type { AnalyzeReviewRequest, SentimentResult } from "@/types/sentiment";

export function useSentiment() {
  const [result, setResult] = useState<SentimentResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyze = useCallback(async (payload: AnalyzeReviewRequest) => {
    const trimmed = payload.reviewText.trim();
    if (trimmed.length < 10) {
      setError("Please enter at least 10 characters so the sentiment analyzer can evaluate the review.");
      return null;
    }

    setLoading(true);
    setError(null);

    try {
      const prediction = await analyzeReview({
        movieTitle: payload.movieTitle.trim() || "Untitled Film",
        reviewText: trimmed,
      });
      setResult(prediction);
      return prediction;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to analyze review right now.";
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  return { result, loading, error, analyze, reset, setResult, setError };
}
