"use client";

import React, { useMemo, useState } from "react";
import { AlertCircle, ArrowRight } from "lucide-react";
import { ResultPanel } from "@/components/analyzer/ResultPanel";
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
  const [cursor, setCursor] = useState({ x: 50, y: 40 });

  const wordCount = useMemo(() => {
    const trimmed = reviewText.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [reviewText]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCursor({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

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

  const spotlightColor = !result
    ? "rgba(234, 181, 74, 0.04)"
    : result.sentiment === "positive"
    ? "rgba(52, 211, 153, 0.04)"
    : "rgba(244, 63, 94, 0.04)";

  return (
    <div
      onMouseMove={handleMouseMove}
      className="relative min-h-[calc(100vh-75px)] w-full overflow-x-hidden bg-[#101113] text-[#F5F5F5]"
    >
      {/* Interactive ambient spotlight (very soft & understated) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-[background] duration-500 ease-out"
        style={{
          background: `radial-gradient(960px circle at ${cursor.x}% ${cursor.y}%, ${spotlightColor}, transparent 78%)`,
        }}
      />

      {/* Ultra-fine 35mm film grain */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.025]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundRepeat: "repeat",
        }}
      />

      {/* Subtle cinema vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.55) 100%)",
        }}
      />

      <div className="relative z-10 flex min-h-[calc(100vh-75px)] w-full flex-col px-8 py-12 sm:py-14 lg:px-16 lg:py-16 xl:px-20">
        {/* Editorial page header */}
        <header className="border-b border-white/10 pb-7">
          <h1 className="font-editorial text-[36px] font-medium leading-tight tracking-[-0.02em] text-[#F5F5F5] sm:text-[44px]">
            Review Analyzer
          </h1>
          <p className="mt-2 text-[15px] text-[#A1A1AA] sm:text-[16px]">
            Paste a movie review to inspect its critical sentiment and tone.
          </p>
        </header>

        {/* Open, unboxed 2-column split */}
        <div className="grid flex-1 grid-cols-1 lg:grid-cols-12">
          {/* Left Side: Review Desk */}
          <form
            onSubmit={handleAnalyze}
            noValidate
            className="flex flex-col justify-between gap-8 py-10 lg:col-span-7 lg:border-r lg:border-white/10 lg:pr-16 xl:pr-20"
          >
            <div className="space-y-7">
              {/* Movie Name: borderless bottom-line journal input */}
              <div>
                <label
                  htmlFor="movie-title"
                  className="block text-[12px] font-medium uppercase tracking-[0.14em] text-[#8E8E93]"
                >
                  Movie Name
                </label>
                <input
                  id="movie-title"
                  type="text"
                  value={movieTitle}
                  onChange={(e) => setMovieTitle(e.target.value)}
                  placeholder="In the Mood for Love"
                  maxLength={120}
                  className="mt-2 w-full border-0 border-b border-white/15 bg-transparent px-0 py-2.5 font-editorial text-[24px] text-[#F5F5F5] placeholder:text-[#52525B] transition-colors focus:border-[#EAB54A] focus:outline-none sm:text-[26px]"
                />
              </div>

              {/* Movie Review */}
              <div>
                <div className="mb-2.5 flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="review-text"
                    className="block text-[12px] font-medium uppercase tracking-[0.14em] text-[#8E8E93]"
                  >
                    Movie Review
                  </label>
                  <span className="tabular-nums text-[12px] text-[#71717A]">
                    {wordCount} {wordCount === 1 ? "word" : "words"} ·{" "}
                    <span
                      className={cn(
                        reviewText.length > MAX_CHARS * 0.9 && "text-rose-400"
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
                  rows={8}
                  placeholder="Write or paste a film review…"
                  className="w-full resize-y border-0 border-b border-white/15 bg-white/[0.02] p-4 text-[16px] leading-[1.7] text-[#F4F4F5] placeholder:text-[#52525B] transition-colors focus:border-[#EAB54A] focus:bg-white/[0.03] focus:outline-none"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 border-l-2 border-rose-400/80 pl-3.5 text-[14px] text-rose-300"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            <div className="space-y-6">
              {/* Single-row action bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
                <div className="flex items-center gap-5">
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-[2px] bg-[#EAB54A] px-5 py-2.5 text-[14px] font-medium text-[#121212] transition-colors duration-150 hover:bg-[#f0c15e] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>{loading ? "Analyzing…" : "Analyze Review"}</span>
                    {!loading && <ArrowRight className="h-4 w-4" strokeWidth={1.75} />}
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={loading && !reviewText}
                    className="cursor-pointer text-[14px] text-[#A1A1AA] transition-colors hover:text-[#F5F5F5] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Clear
                  </button>
                </div>

                <span className="text-[12px] text-[#71717A]">
                  {preferences.autoSaveToHistory ? "Auto-save on" : "Auto-save off"}
                </span>
              </div>

              {/* Single-row inline samples */}
              <div className="flex items-center gap-x-2.5 overflow-x-auto text-[13px] whitespace-nowrap">
                <span className="shrink-0 text-[#71717A]">Samples:</span>
                {EXAMPLE_REVIEWS.map((preset, idx) => (
                  <React.Fragment key={preset.movieTitle}>
                    <button
                      type="button"
                      onClick={() => handlePreset(preset)}
                      className="shrink-0 cursor-pointer text-[#C4C4C8] underline-offset-4 transition-colors hover:text-[#EAB54A] hover:underline"
                    >
                      {preset.movieTitle}
                    </button>
                    {idx < EXAMPLE_REVIEWS.length - 1 && (
                      <span aria-hidden="true" className="text-white/20">
                        ·
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </form>

          {/* Right Side: Editorial Verdict */}
          <div className="border-t border-white/10 py-10 lg:col-span-5 lg:border-t-0 lg:pl-16 xl:pl-20">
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
    </div>
  );
}
