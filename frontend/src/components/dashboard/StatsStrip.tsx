"use client";

import React from "react";
import { motion } from "framer-motion";
import { MOCK_MODEL_METRICS } from "@/data/mockMetrics";
import { useReviews } from "@/context/ReviewContext";
import { formatPercent } from "@/lib/utils";

export function StatsStrip() {
  const { stats } = useReviews();

  const items = [
    {
      index: "01",
      label: "Total Reviews",
      value: stats.total.toString(),
      detail: `${stats.avgConfidence.toFixed(1)}% avg. confidence`,
      accentClass: "text-[var(--cm-ink)]",
    },
    {
      index: "02",
      label: "Positive Reviews",
      value: stats.positive.toString(),
      detail: `${formatPercent(stats.positiveRate)} of archive`,
      accentClass: "text-[var(--cm-positive)]",
    },
    {
      index: "03",
      label: "Negative Reviews",
      value: stats.negative.toString(),
      detail: `${formatPercent(stats.negativeRate)} of archive`,
      accentClass: "text-[var(--cm-negative)]",
    },
    {
      index: "04",
      label: "Model Accuracy",
      value: formatPercent(MOCK_MODEL_METRICS.accuracy),
      detail: "Mock benchmark · TF-IDF + LR",
      accentClass: "text-[var(--cm-amber-ink)]",
    },
  ];

  return (
    <section
      aria-label="Key sentiment metrics"
      className="border-b border-[var(--cm-border)] bg-[var(--cm-surface-elevated)]"
    >
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-2 divide-y divide-[var(--cm-border)] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {items.map((item, idx) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.05 }}
              className="flex flex-col justify-between py-6 pr-4 odd:border-r odd:border-[var(--cm-border)] sm:py-7 lg:px-7 lg:first:pl-0 lg:last:pr-0 lg:odd:border-r-0"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--cm-muted)]">
                  {item.label}
                </span>
                <span className="tabular-nums text-[10px] text-[var(--cm-muted)]">
                  {item.index}
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2.5">
                <span
                  className={`font-editorial tabular-nums text-[34px] font-medium leading-none tracking-[-0.02em] sm:text-[42px] ${item.accentClass}`}
                >
                  {item.value}
                </span>
              </div>
              <p className="mt-2.5 text-xs text-[var(--cm-ink-secondary)]">
                {item.detail}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
