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
      note: "Positive reviews predicted as positive.",
      tileClass:
        "bg-emerald-500/[0.11] hover:bg-emerald-500/[0.18] hover:border-emerald-400/40",
      accentClass: "text-emerald-300",
    },
    {
      id: "fn",
      label: "False Negative",
      short: "FN",
      count: data.falseNegative,
      note: "Positive reviews predicted as negative.",
      tileClass:
        "bg-rose-500/[0.08] hover:bg-rose-500/[0.15] hover:border-rose-400/35",
      accentClass: "text-rose-300",
    },
    {
      id: "fp",
      label: "False Positive",
      short: "FP",
      count: data.falsePositive,
      note: "Negative reviews predicted as positive.",
      tileClass:
        "bg-rose-500/[0.08] hover:bg-rose-500/[0.15] hover:border-rose-400/35",
      accentClass: "text-rose-300",
    },
    {
      id: "tn",
      label: "True Negative",
      short: "TN",
      count: data.trueNegative,
      note: "Negative reviews predicted as negative.",
      tileClass:
        "bg-emerald-500/[0.11] hover:bg-emerald-500/[0.18] hover:border-emerald-400/40",
      accentClass: "text-emerald-300",
    },
  ];

  const activeCell = cells.find((c) => c.id === hovered) ?? cells[0];

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-baseline justify-between border-b border-white/10 pb-3.5">
        <h2 className="font-editorial text-[22px] font-medium text-[#F5F5F5] sm:text-[24px]">
          Confusion Matrix
        </h2>
        <span className="tabular-nums text-[13px] text-[#8E8E93]">
          n = {total.toLocaleString()}
        </span>
      </div>

      <div className="my-6 space-y-3">
        <div className="grid grid-cols-[104px_1fr_1fr] gap-3 text-center text-[12px] font-medium text-[#8E8E93]">
          <span />
          <span>Pred. Positive</span>
          <span>Pred. Negative</span>
        </div>

        <div className="grid grid-cols-[104px_1fr_1fr] items-stretch gap-3">
          <div className="flex items-center justify-end pr-2 text-right text-[12px] font-medium text-[#8E8E93]">
            Actual Positive
          </div>
          {cells.slice(0, 2).map((cell) => (
            <button
              key={cell.id}
              type="button"
              onMouseEnter={() => setHovered(cell.id)}
              onFocus={() => setHovered(cell.id)}
              className={`flex min-h-[126px] cursor-pointer flex-col items-center justify-center rounded-[4px] border border-white/[0.08] p-5 text-center backdrop-blur-md transition-all duration-200 ${cell.tileClass}`}
            >
              <span className="text-[12px] font-medium text-[#D4D4D8]">
                {cell.label}
              </span>
              <span
                className={`mt-2 font-editorial tabular-nums text-[32px] font-medium leading-none sm:text-[36px] ${cell.accentClass}`}
              >
                {cell.count.toLocaleString()}
              </span>
              <span className="mt-1.5 tabular-nums text-[12px] text-[#A1A1AA]">
                {((cell.count / total) * 100).toFixed(1)}%
              </span>
            </button>
          ))}

          <div className="flex items-center justify-end pr-2 text-right text-[12px] font-medium text-[#8E8E93]">
            Actual Negative
          </div>
          {cells.slice(2, 4).map((cell) => (
            <button
              key={cell.id}
              type="button"
              onMouseEnter={() => setHovered(cell.id)}
              onFocus={() => setHovered(cell.id)}
              className={`flex min-h-[126px] cursor-pointer flex-col items-center justify-center rounded-[4px] border border-white/[0.08] p-5 text-center backdrop-blur-md transition-all duration-200 ${cell.tileClass}`}
            >
              <span className="text-[12px] font-medium text-[#D4D4D8]">
                {cell.label}
              </span>
              <span
                className={`mt-2 font-editorial tabular-nums text-[32px] font-medium leading-none sm:text-[36px] ${cell.accentClass}`}
              >
                {cell.count.toLocaleString()}
              </span>
              <span className="mt-1.5 tabular-nums text-[12px] text-[#A1A1AA]">
                {((cell.count / total) * 100).toFixed(1)}%
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-white/10 pt-3.5 text-[13px] text-[#A1A1AA]">
        <span className="mr-1.5 font-medium text-[#F5F5F5]">
          {activeCell.short} ({activeCell.count.toLocaleString()}):
        </span>
        {activeCell.note}
      </div>
    </div>
  );
}
