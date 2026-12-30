"use client";

import React, { useMemo, useState } from "react";
import { AlertCircle, ArrowRight, RotateCcw, Sparkles } from "lucide-react";
import { ResultPanel } from "@/components/analyzer/ResultPanel";
import { ActionButton, SectionHeading } from "@/components/ui/EditorialPrimitives";
import { useReviews } from "@/context/ReviewContext";
import { EXAMPLE_REVIEWS } from "@/data/mockReviews";
import { useSentiment } from "@/hooks/useSentiment";
import { cn } from "@/lib/utils";

const MAX_CHARS = 2500;

export default function AnalyzerPage() {
  const { addReview, preferences } = useReviews();
  const { result, loading, error, analyze, reset, setError } = useSentiment();

  const [movieTitle, setMovieTitle] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [savedToHistory, setSavedToHistory] = useState(false);

  const wordCount = useMemo(() => {
    const trimmed = reviewText.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [reviewText]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedToHistory(false);
    const prediction = await analyze({ movieTitle, reviewText });
    if (prediction && preferences.autoSaveToHistory) {
      addReview(movieTitle || "Untitled Film", reviewText, prediction);
      setSavedToHistory(true);
    }
  };

  const handlePreset = (preset: (typeof EXAMPLE_REVIEWS)[number]) => {
    setMovieTitle(preset.movieTitle);
    setReviewText(preset.reviewText);
    setError(null);
    setSavedToHistory(false);
  };

  const handleReset = () => {
    setMovieTitle("");
    setReviewText("");
    setSavedToHistory(false);
    reset();
  };

  return (
    <div className="mx-auto max-w-[1380px] space-y-8 px-4 py-10 sm:px-6 sm:py-12 lg:px-10">
      <SectionHeading
        index="01"
        eyebrow="Live Studio · Split-Screen Desk"
        title="Sentiment Analyzer"
        description="Compose or paste a film critique to inspect simulated polarity probabilities, confidence certainty, and influential vocabulary."
      />

      {/* Split-screen workspace */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left panel: Editorial Writing Studio */}
        <form
          onSubmit={handleAnalyze}
          className="flex flex-col justify-between space-y-7 lg:col-span-6"
          noValidate
        >
          <div className="space-y-6">
            {/* Movie title field */}
            <div>
              <label
                htmlFor="movie-title"
                className="block text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--cm-muted)]"
              >
                Film Title
              </label>
              <input
                id="movie-title"
                type="text"
                value={movieTitle}
                onChange={(e) => setMovieTitle(e.target.value)}
                placeholder="e.g., In the Mood for Love"
                maxLength={120}
                className="mt-2 w-full border-0 border-b border-[var(--cm-border-strong)] bg-transparent px-0 py-2.5 font-editorial text-2xl text-[var(--cm-ink)] placeholder:text-[var(--cm-muted)]/60 focus:border-[#EAB54A] focus:outline-none"
              />
            </div>

            {/* Large editorial review writing area */}
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="review-text"
                  className="block text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--cm-muted)]"
                >
                  Review Dispatch
                </label>
                <span className="tabular-nums text-[11px] text-[var(--cm-muted)]">
                  {wordCount} {wordCount === 1 ? "word" : "words"} ·{" "}
                  <span
                    className={cn(
                      reviewText.length > MAX_CHARS * 0.9 && "text-[var(--cm-negative)]"
                    )}
                  >
                    {reviewText.length}
                  </span>{" "}
                  / {MAX_CHARS}
                </span>
              </div>

              <textarea
                id="review-text"
                value={reviewText}
                onChange={(e) => {
                  setReviewText(e.target.value.slice(0, MAX_CHARS));
                  if (error) setError(null);
                }}
                rows={10}
                placeholder="Write or paste a movie review here. Notice how phrasing like “not dull”, “painfully unfunny”, or “unforgettable cinematography” shifts the predicted sentiment..."
                className="mt-2.5 w-full resize-y rounded-none border border-[var(--cm-border)] bg-[var(--cm-surface-elevated)] p-5 text-[15px] leading-[1.75] text-[var(--cm-ink)] placeholder:text-[var(--cm-muted)]/75 focus:border-[#EAB54A] focus:outline-none"
              />
            </div>

            {/* Error state */}
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 border-l-2 border-[#CB5050] bg-[var(--cm-negative-tint)] px-4 py-3 text-xs text-[var(--cm-negative)]"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Action bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cm-border)] pb-6">
              <div className="flex flex-wrap items-center gap-3">
                <ActionButton
                  type="submit"
                  variant="amber"
                  size="lg"
                  disabled={loading}
                >
                  <Sparkles className="h-4 w-4" strokeWidth={1.75} />
                  <span>{loading ? "Analyzing…" : "Analyze Review"}</span>
                  {!loading && <ArrowRight className="h-3.5 w-3.5" />}
                </ActionButton>
                <ActionButton
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={handleReset}
                  disabled={loading && !reviewText}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </ActionButton>
              </div>
              <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--cm-muted)]">
                {preferences.autoSaveToHistory
                  ? "Auto-save enabled"
                  : "Manual history mode"}
              </span>
            </div>
          </div>

          {/* Example reviews */}
          <div className="space-y-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--cm-muted)]">
              Try an Editorial Example
            </p>
            <div className="grid grid-cols-1 divide-y divide-[var(--cm-border)] border border-[var(--cm-border)] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              {EXAMPLE_REVIEWS.map((preset, idx) => (
                <button
                  key={preset.movieTitle}
                  type="button"
                  onClick={() => handlePreset(preset)}
                  className={cn(
                    "group cursor-pointer p-4 text-left transition-colors hover:bg-[var(--cm-surface-elevated)]",
                    idx >= 2 && "sm:border-t sm:border-[var(--cm-border)]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-editorial text-base font-medium text-[var(--cm-ink)] group-hover:text-[var(--cm-amber-ink)]">
                      {preset.movieTitle}
                    </span>
                    <span
                      className={cn(
                        "h-1.5 w-1.5 shrink-0 rounded-full",
                        preset.tone === "positive" && "bg-[#32886F]",
                        preset.tone === "negative" && "bg-[#CB5050]",
                        preset.tone === "mixed" && "bg-[#EAB54A]"
                      )}
                    />
                  </div>
                  <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-[var(--cm-muted)]">
                    {preset.label}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </form>

        {/* Right panel: Dynamic Result Surface */}
        <div className="lg:col-span-6">
          <ResultPanel
            movieTitle={movieTitle}
            reviewText={reviewText}
            result={result}
            loading={loading}
            savedToHistory={savedToHistory}
          />
        </div>
      </div>
    </div>
  );
}
