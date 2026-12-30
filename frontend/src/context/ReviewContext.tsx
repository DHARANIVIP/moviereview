"use client";

import React, { createContext, useCallback, useContext, useMemo } from "react";
import { HISTORICAL_TREND_BASE, INITIAL_MOCK_REVIEWS } from "@/data/mockReviews";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { formatRelativeDateKey, formatShortDate, generateId, shortMovieTitle } from "@/lib/utils";
import type {
  AppPreferences,
  MovieComparisonPoint,
  ReviewRecord,
  SentimentResult,
  TrendPoint,
} from "@/types/sentiment";

const REVIEWS_KEY = "cinemood-reviews-v1";
const PREFS_KEY = "cinemood-preferences-v1";

const DEFAULT_PREFERENCES: AppPreferences = {
  autoSaveToHistory: true,
  defaultHistoryView: "timeline",
  showConfidenceBands: true,
  compactDensity: false,
};

interface ReviewContextValue {
  reviews: ReviewRecord[];
  hydrated: boolean;
  preferences: AppPreferences;
  updatePreferences: (patch: Partial<AppPreferences>) => void;
  addReview: (
    movieTitle: string,
    reviewText: string,
    result: SentimentResult,
    batchId?: string
  ) => ReviewRecord;
  addBulkReviews: (
    entries: Array<{ movieTitle: string; reviewText: string; result: SentimentResult }>,
    batchId: string
  ) => number;
  deleteReview: (id: string) => void;
  clearAllReviews: () => void;
  resetDemoData: () => void;
  stats: {
    total: number;
    positive: number;
    negative: number;
    positiveRate: number;
    negativeRate: number;
    avgConfidence: number;
  };
  trends: TrendPoint[];
  movieComparison: MovieComparisonPoint[];
}

const ReviewContext = createContext<ReviewContextValue | undefined>(undefined);

export function ReviewProvider({ children }: { children: React.ReactNode }) {
  const {
    value: reviews,
    setValue: setReviews,
    hydrated,
  } = useLocalStorage<ReviewRecord[]>(REVIEWS_KEY, INITIAL_MOCK_REVIEWS);

  const { value: preferences, setValue: setPreferences } =
    useLocalStorage<AppPreferences>(PREFS_KEY, DEFAULT_PREFERENCES);

  const updatePreferences = useCallback(
    (patch: Partial<AppPreferences>) => {
      setPreferences((prev) => ({ ...prev, ...patch }));
    },
    [setPreferences]
  );

  const addReview = useCallback(
    (
      movieTitle: string,
      reviewText: string,
      result: SentimentResult,
      batchId?: string
    ): ReviewRecord => {
      const record: ReviewRecord = {
        id: generateId("rev"),
        movieTitle: movieTitle.trim() || "Untitled Film",
        reviewText: reviewText.trim(),
        sentiment: result.sentiment,
        confidence: result.confidence,
        positiveProbability: result.positiveProbability,
        negativeProbability: result.negativeProbability,
        influentialWords: result.influentialWords,
        analyzedAt: new Date().toISOString(),
        source: result.source,
        batchId,
      };
      setReviews((prev) => [record, ...prev]);
      return record;
    },
    [setReviews]
  );

  const addBulkReviews = useCallback(
    (
      entries: Array<{ movieTitle: string; reviewText: string; result: SentimentResult }>,
      batchId: string
    ): number => {
      const now = Date.now();
      const created: ReviewRecord[] = entries.map((entry, idx) => ({
        id: generateId("bulk"),
        movieTitle: entry.movieTitle.trim() || "Untitled Film",
        reviewText: entry.reviewText.trim(),
        sentiment: entry.result.sentiment,
        confidence: entry.result.confidence,
        positiveProbability: entry.result.positiveProbability,
        negativeProbability: entry.result.negativeProbability,
        influentialWords: entry.result.influentialWords,
        analyzedAt: new Date(now - idx * 1000).toISOString(),
        source: entry.result.source,
        batchId,
      }));
      setReviews((prev) => [...created, ...prev]);
      return created.length;
    },
    [setReviews]
  );

  const deleteReview = useCallback(
    (id: string) => {
      setReviews((prev) => prev.filter((item) => item.id !== id));
    },
    [setReviews]
  );

  const clearAllReviews = useCallback(() => {
    setReviews([]);
  }, [setReviews]);

  const resetDemoData = useCallback(() => {
    setReviews(INITIAL_MOCK_REVIEWS);
  }, [setReviews]);

  const stats = useMemo(() => {
    const total = reviews.length;
    const positive = reviews.filter((r) => r.sentiment === "positive").length;
    const negative = total - positive;
    const positiveRate = total > 0 ? (positive / total) * 100 : 0;
    const negativeRate = total > 0 ? (negative / total) * 100 : 0;
    const avgConfidence =
      total > 0
        ? reviews.reduce((acc, r) => acc + r.confidence, 0) / total
        : 0;
    return { total, positive, negative, positiveRate, negativeRate, avgConfidence };
  }, [reviews]);

  const trends = useMemo<TrendPoint[]>(() => {
    const buckets = new Map<string, { positive: number; negative: number; label: string }>();

    for (const seed of HISTORICAL_TREND_BASE) {
      buckets.set(seed.date, {
        positive: seed.positive,
        negative: seed.negative,
        label: seed.label,
      });
    }

    for (const review of reviews) {
      const key = formatRelativeDateKey(review.analyzedAt);
      const existing = buckets.get(key) ?? {
        positive: 0,
        negative: 0,
        label: formatShortDate(review.analyzedAt),
      };
      if (review.sentiment === "positive") existing.positive += 1;
      else existing.negative += 1;
      buckets.set(key, existing);
    }

    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, counts]) => {
        const total = counts.positive + counts.negative;
        return {
          date,
          label: counts.label,
          positive: counts.positive,
          negative: counts.negative,
          total,
          positiveRate: total > 0 ? Number(((counts.positive / total) * 100).toFixed(1)) : 0,
        };
      });
  }, [reviews]);

  const movieComparison = useMemo<MovieComparisonPoint[]>(() => {
    const map = new Map<
      string,
      { movieTitle: string; positive: number; negative: number; confSum: number }
    >();

    for (const review of reviews) {
      const key = review.movieTitle.trim().toLowerCase();
      const entry = map.get(key) ?? {
        movieTitle: review.movieTitle.trim(),
        positive: 0,
        negative: 0,
        confSum: 0,
      };
      if (review.sentiment === "positive") entry.positive += 1;
      else entry.negative += 1;
      entry.confSum += review.confidence;
      map.set(key, entry);
    }

    return Array.from(map.values())
      .map((item) => {
        const total = item.positive + item.negative;
        const sentimentScore =
          total > 0 ? Math.round(((item.positive - item.negative) / total) * 100) : 0;
        return {
          movieTitle: item.movieTitle,
          shortTitle: shortMovieTitle(item.movieTitle, 16),
          positive: item.positive,
          negative: item.negative,
          total,
          avgConfidence: total > 0 ? Number((item.confSum / total).toFixed(1)) : 0,
          sentimentScore,
        };
      })
      .sort((a, b) => b.total - a.total || b.sentimentScore - a.sentimentScore)
      .slice(0, 7);
  }, [reviews]);

  const value = useMemo<ReviewContextValue>(
    () => ({
      reviews,
      hydrated,
      preferences,
      updatePreferences,
      addReview,
      addBulkReviews,
      deleteReview,
      clearAllReviews,
      resetDemoData,
      stats,
      trends,
      movieComparison,
    }),
    [
      reviews,
      hydrated,
      preferences,
      updatePreferences,
      addReview,
      addBulkReviews,
      deleteReview,
      clearAllReviews,
      resetDemoData,
      stats,
      trends,
      movieComparison,
    ]
  );

  return <ReviewContext.Provider value={value}>{children}</ReviewContext.Provider>;
}

export function useReviews() {
  const ctx = useContext(ReviewContext);
  if (!ctx) {
    throw new Error("useReviews must be used within ReviewProvider");
  }
  return ctx;
}
