"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useReviews } from "@/context/ReviewContext";
import { fetchModelMetrics } from "@/services/sentimentService";
import { formatPercent } from "@/lib/utils";

export default function OverviewPage() {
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

  const kpis = [
    {
      label: "Total Reviews",
      value: stats.total.toLocaleString(),
      detail: `${stats.avgConfidence.toFixed(1)}% avg. confidence`,
      valueClass: "text-[#F5F5F5]",
      topBar: "bg-white/45",
      hoverBorder: "hover:border-white/35",
    },
    {
      label: "Positive Reviews",
      value: stats.positive.toLocaleString(),
      detail: `${formatPercent(stats.positiveRate)} of total`,
      valueClass: "text-[#4ADE80]",
      topBar: "bg-[#4ADE80]",
      hoverBorder: "hover:border-[#4ADE80]/50",
    },
    {
      label: "Negative Reviews",
      value: stats.negative.toLocaleString(),
      detail: `${formatPercent(stats.negativeRate)} of total`,
      valueClass: "text-[#F87171]",
      topBar: "bg-[#F87171]",
      hoverBorder: "hover:border-[#F87171]/50",
    },
    {
      label: "Model Accuracy",
      value: modelAccuracy !== null ? formatPercent(modelAccuracy) : "—",
      detail: modelAccuracy !== null ? "Holdout test set" : "Awaiting model training",
      valueClass: "text-[#F5C518]",
      topBar: "bg-[#F5C518]",
      hoverBorder: "hover:border-[#F5C518]/60",
    },
  ];

  return (
    <div className="relative flex min-h-screen w-full flex-col justify-between overflow-x-hidden bg-[#0E1012] text-[#F5F5F5] lg:h-screen lg:overflow-hidden">
      {/* Full-viewport continuous cinema background */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <img
          src="/images/hero-cinema.jpg"
          alt="Cinema auditorium illuminated by a warm amber projector beam"
          className="h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0a0b0d]/92 via-[#0e1012]/65 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0a0b0d]/85 via-transparent to-[#0a0b0d]/45"
        />
      </div>

      {/* Main viewport-locked content */}
      <div className="cm-container relative z-10 flex flex-1 flex-col justify-between pt-[108px] pb-8 sm:pt-[118px] sm:pb-10 lg:pb-12">
        {/* Hero block */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="my-auto max-w-3xl py-8"
        >
          <h1 className="font-editorial text-[44px] font-medium leading-[1.06] tracking-[-0.02em] text-[#F5F5F5] sm:text-[60px] lg:text-[68px]">
            Every Review Tells a Story.
          </h1>

          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-[#E4E4E7] sm:text-[19px]">
            Discover audience sentiment through movie reviews.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              href="/analyzer"
              className="inline-flex items-center gap-2 rounded-[3px] border border-[#EAB54A] bg-[#EAB54A] px-6 py-3 text-[15px] font-medium text-[#151719] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#f5c518] hover:shadow-[0_0_26px_rgba(245,197,24,0.4)] sm:text-[16px]"
            >
              <span>Analyze Review</span>
            </Link>
            <Link
              href="/model-insights"
              className="inline-flex items-center gap-2 rounded-[3px] border border-white/35 bg-black/25 px-6 py-3 text-[15px] font-medium text-[#F5F5F5] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F5C518]/80 hover:bg-black/40 sm:text-[16px]"
            >
              <span>Model Insights</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>
        </motion.div>

        {/* Glassmorphic KPI cards near bottom */}
        <section aria-label="Key metrics" className="w-full pt-4">
          <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4 lg:gap-5">
            {kpis.map((item, idx) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.08 + idx * 0.05 }}
                className={`group relative overflow-hidden rounded-[4px] border border-white/15 bg-black/40 p-5 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-black/50 sm:p-6 ${item.hoverBorder}`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-[2px] opacity-90 transition-opacity group-hover:opacity-100 ${item.topBar}`}
                />
                <span className="block text-[13px] font-medium text-[#D4D4D8] sm:text-[14px]">
                  {item.label}
                </span>
                <span
                  className={`mt-2.5 block font-editorial tabular-nums text-[32px] font-semibold leading-none tracking-[-0.02em] sm:text-[38px] lg:text-[42px] ${item.valueClass}`}
                >
                  {item.value}
                </span>
                <span className="mt-2 block text-[13px] text-[#B5B5B5] sm:text-[14px]">
                  {item.detail}
                </span>
              </motion.div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
