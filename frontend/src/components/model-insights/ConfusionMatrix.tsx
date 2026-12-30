"use client";

import React, { useState } from "react";
import type { ConfusionMatrixData } from "@/types/sentiment";

interface ConfusionMatrixProps {
  data: ConfusionMatrixData;
}

export function ConfusionMatrix({ data }: ConfusionMatrixProps) {
  const [hovered, setHovered] = useState<string | null>(null);

  const total =
    data.truePositive +
    data.falseNegative +
    data.falsePositive +
    data.trueNegative;

  const cells = [
    {
      id: "tp",
      label: "True Positive",
      short: "TP",
      count: data.truePositive,
      actual: "Positive",
      predicted: "Positive",
      isCorrect: true,
      note: "Positive reviews correctly predicted as Positive.",
      bg: "rgba(50, 136, 111, 0.28)",
    },
    {
      id: "fn",
      label: "False Negative",
      short: "FN",
      count: data.falseNegative,
      actual: "Positive",
      predicted: "Negative",
      isCorrect: false,
      note: "Positive reviews mistakenly labeled Negative (missed acclaim).",
      bg: "rgba(203, 80, 80, 0.14)",
    },
    {
      id: "fp",
      label: "False Positive",
      short: "FP",
      count: data.falsePositive,
      actual: "Negative",
      predicted: "Positive",
      isCorrect: false,
      note: "Negative reviews mistakenly labeled Positive (false acclaim).",
      bg: "rgba(203, 80, 80, 0.18)",
    },
    {
      id: "tn",
      label: "True Negative",
      short: "TN",
      count: data.trueNegative,
      actual: "Negative",
      predicted: "Negative",
      isCorrect: true,
      note: "Negative reviews correctly predicted as Negative.",
      bg: "rgba(50, 136, 111, 0.24)",
    },
  ];

  const activeCell = cells.find((c) => c.id === hovered) ?? cells[0];

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="border-b border-[var(--cm-border)] pb-3">
        <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--cm-muted)]">
          Figure 01 · Error Matrix
        </p>
        <h3 className="mt-1 font-editorial text-xl font-medium text-[var(--cm-ink)]">
          Confusion Matrix Heatmap
        </h3>
      </div>

      <div className="my-5 space-y-3">
        <div className="grid grid-cols-[88px_1fr_1fr] gap-2 text-center text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--cm-muted)]">
          <span />
          <span>Pred: Positive</span>
          <span>Pred: Negative</span>
        </div>

        <div className="grid grid-cols-[88px_1fr_1fr] items-stretch gap-2">
          <div className="flex items-center justify-end pr-2 text-right text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--cm-muted)]">
            Actual: Positive
          </div>
          {cells.slice(0, 2).map((cell) => (
            <button
              key={cell.id}
              type="button"
              onMouseEnter={() => setHovered(cell.id)}
              onFocus={() => setHovered(cell.id)}
              className="flex min-h-[112px] cursor-pointer flex-col items-center justify-center border border-[var(--cm-border)] p-4 text-center transition-colors hover:border-[var(--cm-ink)]"
              style={{ backgroundColor: cell.bg }}
            >
              <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--cm-ink-secondary)]">
                {cell.label}
              </span>
              <span className="mt-1.5 font-editorial tabular-nums text-3xl font-medium text-[var(--cm-ink)]">
                {cell.count.toLocaleString()}
              </span>
              <span className="mt-1 tabular-nums text-[11px] text-[var(--cm-ink-secondary)]">
                {((cell.count / total) * 100).toFixed(1)}% of test set
              </span>
            </button>
          ))}

          <div className="flex items-center justify-end pr-2 text-right text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--cm-muted)]">
            Actual: Negative
          </div>
          {cells.slice(2, 4).map((cell) => (
            <button
              key={cell.id}
              type="button"
              onMouseEnter={() => setHovered(cell.id)}
              onFocus={() => setHovered(cell.id)}
              className="flex min-h-[112px] cursor-pointer flex-col items-center justify-center border border-[var(--cm-border)] p-4 text-center transition-colors hover:border-[var(--cm-ink)]"
              style={{ backgroundColor: cell.bg }}
            >
              <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--cm-ink-secondary)]">
                {cell.label}
              </span>
              <span className="mt-1.5 font-editorial tabular-nums text-3xl font-medium text-[var(--cm-ink)]">
                {cell.count.toLocaleString()}
              </span>
              <span className="mt-1 tabular-nums text-[11px] text-[var(--cm-ink-secondary)]">
                {((cell.count / total) * 100).toFixed(1)}% of test set
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-[var(--cm-border)] pt-3.5 text-xs text-[var(--cm-ink-secondary)]">
        <span className="mr-1.5 font-semibold uppercase tracking-[0.12em] text-[var(--cm-ink)]">
          {activeCell.short} ({activeCell.count.toLocaleString()}):
        </span>
        {activeCell.note}
      </div>
    </div>
  );
}
