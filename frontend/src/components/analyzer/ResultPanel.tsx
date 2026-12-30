"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { ProbabilityRing } from "@/components/analyzer/ProbabilityRing";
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

  return (
    <div className="flex h-full flex-col">
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-1 flex-col items-start justify-center py-20"
          >
            <Loader2
              className="h-5 w-5 animate-spin text-[#EAB54A]"
              strokeWidth={1.6}
            />
            <p className="mt-4 font-editorial text-[22px] text-[#F5F5F5]">
              Reading the review…
            </p>
          </motion.div>
        ) : !result ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-1 flex-col justify-center py-16"
          >
            <p className="text-[12px] font-medium uppercase tracking-[0.18em] text-[#71717A]">
              Verdict
            </p>
            <h2 className="mt-3 font-editorial text-[32px] font-medium leading-tight text-[#F5F5F5]/45">
              Awaiting review
            </h2>
            <p className="mt-3 max-w-xs text-[14px] leading-relaxed text-[#71717A]">
              Enter a film review on the left or pick a sample below the editor
              to reveal its sentiment verdict.
            </p>
          </motion.div>
        ) : (
          <motion.div
            key={`${result.sentiment}-${result.confidence}-${reviewText.length}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-1 flex-col justify-between gap-9"
          >
            {/* Quiet eyebrow + Saved check */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
              <span className="text-[12px] font-medium uppercase tracking-[0.18em] text-[#8E8E93]">
                Verdict
              </span>
              {savedToHistory && (
                <span className="inline-flex items-center gap-1.5 text-[12px] text-[#A1A1AA]">
                  <Check className="h-3.5 w-3.5 text-emerald-400" strokeWidth={2} />
                  Saved
                </span>
              )}
            </div>

            {/* Movie title + confident serif readout + ultra-thin arc */}
            <div className="flex items-center justify-between gap-6">
              <div className="min-w-0">
                <p className="truncate text-[14px] text-[#A1A1AA]">
                  {movieTitle.trim() || "Untitled Film"}
                </p>
                <p
                  className={cn(
                    "mt-2 font-editorial text-[48px] font-medium leading-none tracking-[-0.025em] sm:text-[56px]",
                    isPositive ? "text-emerald-300" : "text-rose-300"
                  )}
                >
                  {isPositive ? "Positive" : "Negative"}
                </p>
              </div>

              <div className="shrink-0">
                <ProbabilityRing
                  confidence={result.confidence}
                  sentiment={result.sentiment}
                  size={112}
                  strokeWidth={3}
                />
              </div>
            </div>

            {/* Slim 4px confidence breakdown bar */}
            <div className="space-y-3 border-t border-white/10 pt-6">
              <span className="block text-[12px] font-medium uppercase tracking-[0.14em] text-[#8E8E93]">
                Confidence Breakdown
              </span>

              <div className="flex h-[4px] w-full overflow-hidden bg-white/10">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${result.positiveProbability}%` }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  className="h-full bg-emerald-400/90"
                />
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${result.negativeProbability}%` }}
                  transition={{ duration: 0.6, delay: 0.04, ease: "easeOut" }}
                  className="h-full bg-rose-400/90"
                />
              </div>

              <div className="flex items-center justify-between text-[13px] tabular-nums text-[#C4C4C8]">
                <span>
                  Positive{" "}
                  <span className="text-emerald-300">
                    {formatPercent(result.positiveProbability)}
                  </span>
                </span>
                <span>
                  Negative{" "}
                  <span className="text-rose-300">
                    {formatPercent(result.negativeProbability)}
                  </span>
                </span>
              </div>
            </div>

            {/* Flat monospaced editorial key word tags */}
            <div className="space-y-3 border-t border-white/10 pt-6">
              <span className="block text-[12px] font-medium uppercase tracking-[0.14em] text-[#8E8E93]">
                Key Words
              </span>

              {result.influentialWords.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {result.influentialWords.map((item) => {
                    const pos = item.polarity === "positive";
                    return (
                      <span
                        key={item.word}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-[2px] px-2.5 py-1 font-mono text-[12px]",
                          pos
                            ? "bg-emerald-400/[0.08] text-emerald-200/95"
                            : "bg-rose-400/[0.08] text-rose-200/95"
                        )}
                      >
                        <span>{item.word}</span>
                        <span className="tabular-nums opacity-65">
                          {item.weight > 0 ? "+" : ""}
                          {item.weight.toFixed(2)}
                        </span>
                      </span>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[13px] italic text-[#71717A]">
                  No standout keywords detected.
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
