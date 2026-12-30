"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Film,
  Loader2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { ProbabilityRing } from "@/components/analyzer/ProbabilityRing";
import { DemoNotice } from "@/components/ui/EditorialPrimitives";
import { cn, formatPercent } from "@/lib/utils";
import type { SentimentResult } from "@/types/sentiment";

interface ResultPanelProps {
  movieTitle: string;
  reviewText: string;
  result: SentimentResult | null;
  loading: boolean;
  savedToHistory: boolean;
}

export function ResultPanel({
  movieTitle,
  reviewText,
  result,
  loading,
  savedToHistory,
}: ResultPanelProps) {
  const isPositive = result?.sentiment === "positive";
  const accentColor = result ? (isPositive ? "#32886F" : "#CB5050") : undefined;

  return (
    <div
      className={cn(
        "flex h-full flex-col justify-between border transition-colors duration-300",
        !result && "border-[var(--cm-border)] bg-[var(--cm-surface-elevated)]",
        result && isPositive && "border-[#32886F]/60 bg-[var(--cm-positive-tint)]",
        result && !isPositive && "border-[#CB5050]/60 bg-[var(--cm-negative-tint)]"
      )}
    >
      {/* Top verdict rule */}
      <div
        className="h-[3px] w-full transition-colors duration-300"
        style={{ backgroundColor: accentColor ?? "var(--cm-border-strong)" }}
      />

      <div className="flex flex-1 flex-col p-6 sm:p-8">
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-1 flex-col items-center justify-center py-20 text-center"
            >
              <Loader2 className="h-8 w-8 animate-spin text-[#EAB54A]" strokeWidth={1.6} />
              <p className="mt-5 font-editorial text-2xl text-[var(--cm-ink)]">
                Reading Tone &amp; Cadence…
              </p>
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-[var(--cm-ink-secondary)]">
                Scoring lexical markers, negation phrases, and polarity balance
                in demonstration mode.
              </p>
            </motion.div>
          ) : !result ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-1 flex-col items-center justify-center py-20 text-center"
            >
              <div className="flex h-14 w-14 items-center justify-center border border-[var(--cm-border-strong)] text-[var(--cm-muted)]">
                <Film className="h-6 w-6" strokeWidth={1.4} />
              </div>
              <h3 className="mt-6 font-editorial text-2xl font-medium text-[var(--cm-ink)]">
                Awaiting Review Dispatch
              </h3>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--cm-ink-secondary)]">
                Compose a film review on the left or choose one of the curated
                examples to inspect its predicted sentiment, probability ring,
                and influential words.
              </p>
              <div className="mt-8 grid w-full max-w-xs grid-cols-2 divide-x divide-[var(--cm-border)] border-t border-[var(--cm-border)] pt-4 text-[11px] uppercase tracking-[0.16em] text-[var(--cm-muted)]">
                <span className="text-[var(--cm-positive)]">Positive · #32886F</span>
                <span className="text-[var(--cm-negative)]">Negative · #CB5050</span>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={`${result.sentiment}-${result.confidence}-${reviewText.length}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="flex flex-1 flex-col justify-between gap-8"
            >
              {/* Header & Large Typography Verdict */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cm-border)] pb-3.5">
                  <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--cm-muted)]">
                    Sentiment Verdict ·{" "}
                    {result.source === "mock" ? "Demonstration" : "Live API"}
                  </span>
                  {savedToHistory && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--cm-ink-secondary)]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--cm-positive)]" />
                      Saved to History
                    </span>
                  )}
                </div>

                <div className="mt-6 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-[var(--cm-ink-secondary)]">
                      {movieTitle.trim() || "Untitled Film"}
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      <h2
                        className="font-editorial text-5xl font-medium tracking-[-0.03em] sm:text-[58px]"
                        style={{ color: accentColor }}
                      >
                        {isPositive ? "Positive" : "Negative"}
                      </h2>
                      {isPositive ? (
                        <TrendingUp
                          className="h-7 w-7 text-[var(--cm-positive)]"
                          strokeWidth={1.6}
                        />
                      ) : (
                        <TrendingDown
                          className="h-7 w-7 text-[var(--cm-negative)]"
                          strokeWidth={1.6}
                        />
                      )}
                    </div>
                    <p className="mt-2 max-w-xs text-xs leading-relaxed text-[var(--cm-ink-secondary)]">
                      {isPositive
                        ? "The language carries favorable critical signals, praise, or emotional resonance."
                        : "The language leans critical, citing shortcomings, pacing fatigue, or weak execution."}
                    </p>
                  </div>

                  <div className="shrink-0 self-center sm:self-auto">
                    <ProbabilityRing
                      confidence={result.confidence}
                      sentiment={result.sentiment}
                      size={168}
                      strokeWidth={9}
                    />
                  </div>
                </div>
              </div>

              {/* Probability comparison */}
              <div className="space-y-3 border-t border-[var(--cm-border)] pt-5">
                <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--cm-muted)]">
                  <span>Probability Distribution</span>
                  <span className="tabular-nums">Total 100.0%</span>
                </div>

                <div className="flex h-3 w-full overflow-hidden bg-[var(--cm-surface)]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${result.positiveProbability}%` }}
                    transition={{ duration: 0.7, ease: "easeOut" }}
                    className="h-full bg-[#32886F]"
                  />
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${result.negativeProbability}%` }}
                    transition={{ duration: 0.7, delay: 0.05, ease: "easeOut" }}
                    className="h-full bg-[#CB5050]"
                  />
                </div>

                <div className="grid grid-cols-2 divide-x divide-[var(--cm-border)] pt-1 text-xs tabular-nums">
                  <div className="pr-4">
                    <span className="block text-[10px] uppercase tracking-[0.15em] text-[var(--cm-positive)]">
                      Positive Probability
                    </span>
                    <span className="mt-0.5 block font-editorial text-2xl font-medium text-[var(--cm-ink)]">
                      {formatPercent(result.positiveProbability)}
                    </span>
                  </div>
                  <div className="pl-4">
                    <span className="block text-[10px] uppercase tracking-[0.15em] text-[var(--cm-negative)]">
                      Negative Probability
                    </span>
                    <span className="mt-0.5 block font-editorial text-2xl font-medium text-[var(--cm-ink)]">
                      {formatPercent(result.negativeProbability)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Influential words */}
              <div className="space-y-3 border-t border-[var(--cm-border)] pt-5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--cm-muted)]">
                    Influential Words &amp; Phrases
                  </span>
                  <span className="text-[11px] text-[var(--cm-muted)]">
                    Estimated polarity weight
                  </span>
                </div>

                {result.influentialWords.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {result.influentialWords.map((item) => {
                      const pos = item.polarity === "positive";
                      return (
                        <span
                          key={item.word}
                          className={cn(
                            "inline-flex items-center gap-2 border px-2.5 py-1 text-xs",
                            pos
                              ? "border-[#32886F]/40 bg-[var(--cm-surface)] text-[var(--cm-positive)]"
                              : "border-[#CB5050]/40 bg-[var(--cm-surface)] text-[var(--cm-negative)]"
                          )}
                        >
                          <span className="font-medium">{item.word}</span>
                          <span className="tabular-nums text-[10px] opacity-80">
                            {item.weight > 0 ? "+" : ""}
                            {item.weight.toFixed(2)}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs italic text-[var(--cm-ink-secondary)]">
                    No high-weight lexicon keywords detected. Probability reflects
                    overall fallback heuristic phrasing.
                  </p>
                )}
              </div>

              {/* Disclaimer + meta */}
              <div className="space-y-3">
                <DemoNotice
                  label={result.source === "mock" ? "Demonstration Result" : "Live Prediction"}
                  message={result.disclaimer}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.16em] text-[var(--cm-muted)] tabular-nums">
                  <span>Engine: {result.modelVersion}</span>
                  <span>Latency: {result.latencyMs}ms</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
