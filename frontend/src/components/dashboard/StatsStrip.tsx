"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useReviews } from "@/context/ReviewContext";
import { fetchModelMetrics } from "@/services/sentimentService";
import { formatPercent } from "@/lib/utils";

export function StatsStrip() {
  const { stats } = useReviews();
  const [modelAccuracy, setModelAccuracy] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetchModelMetrics()
      .then((m) => {
        if (active && typeof m.accuracy === "number") setModelAccuracy(m.accuracy);
      })
      .catch(() => {
        if (active) setModelAccuracy(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const items = [
    {
      label: "Total Reviews",
      value: stats.total.toLocaleString(),
      detail: `${stats.avgConfidence.toFixed(1)}% avg. confidence`,
      accentClass: "text-[var(--cm-ink)]",
      topBar: "bg-[var(--cm-ink-secondary)]/55",
      hoverBorder: "hover:border-[var(--cm-border-strong)]",
    },
    {
      label: "Positive Reviews",
      value: stats.positive.toLocaleString(),
      detail: `${formatPercent(stats.positiveRate)} of total`,
      accentClass: "text-[var(--cm-positive)]",
      topBar: "bg-[var(--cm-positive)]",
      hoverBorder: "hover:border-[var(--cm-positive)]/50",
    },
    {
      label: "Negative Reviews",
      value: stats.negative.toLocaleString(),
      detail: `${formatPercent(stats.negativeRate)} of total`,
      accentClass: "text-[var(--cm-negative)]",
      topBar: "bg-[var(--cm-negative)]",
      hoverBorder: "hover:border-[var(--cm-negative)]/50",
    },
    {
      label: "Model Accuracy",
      value: modelAccuracy !== null ? formatPercent(modelAccuracy) : "—",
      detail: modelAccuracy !== null ? "Holdout test set" : "Awaiting model training",
      accentClass: "text-[var(--cm-amber-ink)]",
      topBar: "bg-[#EAB54A]",
      hoverBorder: "hover:border-[#EAB54A]/60",
    },
  ];

  return (
    <section
      aria-label="Key metrics"
      className="border-b border-[var(--cm-border)] bg-[var(--cm-surface)] py-8 sm:py-10"
    >
      <div className="cm-container">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {items.map((item, idx) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.05 }}
              className={`group relative overflow-hidden rounded-[3px] border border-[var(--cm-border)] bg-[var(--cm-surface-elevated)] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${item.hoverBorder}`}
            >
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-[2px] opacity-85 transition-opacity group-hover:opacity-100 ${item.topBar}`}
              />
              <span className="block text-[14px] font-medium text-[var(--cm-ink-secondary)]">
                {item.label}
              </span>
              <span
                className={`mt-3 block font-editorial tabular-nums text-[36px] font-semibold leading-none tracking-[-0.02em] sm:text-[42px] ${item.accentClass}`}
              >
                {item.value}
              </span>
              <span className="mt-2.5 block text-[14px] text-[var(--cm-ink-secondary)]">
                {item.detail}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
