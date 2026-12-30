"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Trash2, X } from "lucide-react";
import {
  ActionButton,
  DemoNotice,
  SentimentMark,
} from "@/components/ui/EditorialPrimitives";
import { cn, formatDateHeading, formatPercent, formatTime } from "@/lib/utils";
import type { ReviewRecord } from "@/types/sentiment";

interface ReviewDetailModalProps {
  review: ReviewRecord | null;
  onClose: () => void;
  onDelete: (id: string) => void;
}

export function ReviewDetailModal({
  review,
  onClose,
  onDelete,
}: ReviewDetailModalProps) {
  useEffect(() => {
    if (!review) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [review, onClose]);

  return (
    <AnimatePresence>
      {review && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Review details for ${review.movieTitle}`}
        >
          {/* Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#151719]/65"
          />

          {/* Editorial slide-over panel */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 38 }}
            className="relative z-10 flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-[var(--cm-border-strong)] bg-[var(--cm-surface)]"
          >
            {/* Top accent bar */}
            <div
              className="h-[3px] w-full shrink-0"
              style={{
                backgroundColor:
                  review.sentiment === "positive" ? "#32886F" : "#CB5050",
              }}
            />

            <div className="flex items-start justify-between border-b border-[var(--cm-border)] px-6 py-5 sm:px-8">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--cm-muted)]">
                  Archival Entry · {review.id}
                </p>
                <h2 className="mt-1.5 font-editorial text-2xl font-medium text-[var(--cm-ink)] sm:text-3xl">
                  {review.movieTitle}
                </h2>
                <p className="mt-1 text-xs text-[var(--cm-ink-secondary)]">
                  {formatDateHeading(review.analyzedAt)} · {formatTime(review.analyzedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close review details"
                className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[var(--cm-border)] text-[var(--cm-ink)] transition-colors hover:border-[var(--cm-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-7 px-6 py-6 sm:px-8">
              {/* Verdict */}
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--cm-border)] pb-5">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--cm-muted)]">
                    Predicted Sentiment
                  </span>
                  <div className="mt-1.5">
                    <SentimentMark sentiment={review.sentiment} size="md" />
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--cm-muted)]">
                    Confidence
                  </span>
                  <p className="font-editorial tabular-nums text-4xl font-medium text-[var(--cm-ink)]">
                    {formatPercent(review.confidence)}
                  </p>
                </div>
              </div>

              {/* Full quote */}
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--cm-muted)]">
                  Full Review Text
                </p>
                <blockquote className="mt-3 border-l-2 border-[#EAB54A] pl-4 font-editorial text-lg leading-relaxed text-[var(--cm-ink)]">
                  “{review.reviewText}”
                </blockquote>
              </div>

              {/* Probability split */}
              <div className="space-y-2.5 border-t border-[var(--cm-border)] pt-5">
                <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--cm-muted)]">
                  Probability Split
                </p>
                <div className="flex h-2.5 w-full overflow-hidden bg-[var(--cm-surface-sunken)]">
                  <div
                    className="h-full bg-[#32886F]"
                    style={{ width: `${review.positiveProbability}%` }}
                  />
                  <div
                    className="h-full bg-[#CB5050]"
                    style={{ width: `${review.negativeProbability}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs tabular-nums">
                  <span className="text-[var(--cm-positive)]">
                    Positive: {formatPercent(review.positiveProbability)}
                  </span>
                  <span className="text-[var(--cm-negative)]">
                    Negative: {formatPercent(review.negativeProbability)}
                  </span>
                </div>
              </div>

              {/* Influential words */}
              <div className="space-y-3 border-t border-[var(--cm-border)] pt-5">
                <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--cm-muted)]">
                  Influential Words
                </p>
                {review.influentialWords.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {review.influentialWords.map((item) => (
                      <span
                        key={item.word}
                        className={cn(
                          "border px-2.5 py-1 text-xs",
                          item.polarity === "positive"
                            ? "border-[#32886F]/40 text-[var(--cm-positive)]"
                            : "border-[#CB5050]/40 text-[var(--cm-negative)]"
                        )}
                      >
                        {item.word}{" "}
                        <span className="tabular-nums opacity-75">
                          ({item.weight > 0 ? "+" : ""}
                          {item.weight.toFixed(2)})
                        </span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs italic text-[var(--cm-ink-secondary)]">
                    No lexical drivers stored for this record.
                  </p>
                )}
              </div>

              {review.source === "mock" && (
                <DemoNotice
                  label="Demonstration Record"
                  message="This prediction is stored in your browser's Local Storage for frontend preview."
                />
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--cm-border)] px-6 py-4 sm:px-8">
              <ActionButton
                variant="danger"
                size="sm"
                onClick={() => {
                  onDelete(review.id);
                  onClose();
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Entry</span>
              </ActionButton>
              <ActionButton variant="outline" size="sm" onClick={onClose}>
                Close
              </ActionButton>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
