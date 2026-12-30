"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { ConfusionMatrix } from "@/components/model-insights/ConfusionMatrix";
import { RocCurveChart } from "@/components/model-insights/RocCurveChart";
import { MOCK_MODEL_METRICS } from "@/data/mockMetrics";
import { formatPercent } from "@/lib/utils";

export default function ModelInsightsPage() {
  const m = MOCK_MODEL_METRICS;
  const [cursor, setCursor] = useState({ x: 50, y: 38 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCursor({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const kpis = [
    { label: "Accuracy", value: formatPercent(m.accuracy) },
    { label: "Precision", value: formatPercent(m.precision) },
    { label: "Recall", value: formatPercent(m.recall) },
    { label: "F1 Score", value: formatPercent(m.f1Score) },
  ];

  return (
    <div
      onMouseMove={handleMouseMove}
      className="relative min-h-[calc(100vh-75px)] w-full overflow-x-hidden bg-[#101113] text-[#F5F5F5]"
    >
      {/* Subtle interactive cursor spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-[background] duration-500 ease-out"
        style={{
          background: `radial-gradient(960px circle at ${cursor.x}% ${cursor.y}%, rgba(234, 181, 74, 0.04), transparent 78%)`,
        }}
      />

      {/* Ultra-fine 35mm film grain */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.03]"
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

      <div className="relative z-10 flex min-h-[calc(100vh-75px)] w-full flex-col gap-10 px-8 py-10 sm:py-12 lg:px-16 lg:py-14 xl:px-20">
        {/* Clean editorial heading — no technical subtitle */}
        <motion.header
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="border-b border-white/10 pb-6"
        >
          <h1 className="font-editorial text-[36px] font-medium leading-tight tracking-[-0.02em] text-[#F5F5F5] sm:text-[44px]">
            Model Performance
          </h1>
        </motion.header>

        {/* 4-Column translucent glassmorphic KPI strip */}
        <section aria-label="Evaluation metrics">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
            {kpis.map((item, idx) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.05 + idx * 0.05 }}
                className="rounded-[4px] border border-white/[0.08] bg-white/[0.03] px-6 py-5 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.05]"
              >
                <span className="block text-[13px] font-medium text-[#A1A1AA] sm:text-[14px]">
                  {item.label}
                </span>
                <p className="mt-2.5 font-editorial tabular-nums text-[34px] font-medium leading-none tracking-[-0.02em] text-[#F5F5F5] sm:text-[42px]">
                  {item.value}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* 2-Column visual showcase: Confusion Matrix & ROC Curve */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.2 }}
          className="grid flex-1 grid-cols-1 gap-12 border-t border-white/10 pt-10 lg:grid-cols-12 lg:gap-0"
        >
          <div className="lg:col-span-6 lg:border-r lg:border-white/10 lg:pr-12 xl:pr-16">
            <ConfusionMatrix data={m.confusionMatrix} />
          </div>
          <div className="lg:col-span-6 lg:pl-12 xl:pl-16">
            <RocCurveChart data={m.rocCurve} auc={m.rocAuc} />
          </div>
        </motion.section>
      </div>
    </div>
  );
}
