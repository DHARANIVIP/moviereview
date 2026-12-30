"use client";

import React from "react";
import { motion } from "framer-motion";
import type { SentimentLabel } from "@/types/sentiment";

interface ProbabilityRingProps {
  confidence: number;
  sentiment: SentimentLabel;
  size?: number;
  strokeWidth?: number;
}

export function ProbabilityRing({
  confidence,
  sentiment,
  size = 188,
  strokeWidth = 9,
}: ProbabilityRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, confidence));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;
  const accentColor = sentiment === "positive" ? "#32886F" : "#CB5050";

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--cm-border)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={accentColor}
          strokeWidth={strokeWidth}
          strokeLinecap="butt"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--cm-muted)]">
          Confidence
        </span>
        <motion.span
          key={`${sentiment}-${clamped}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mt-1 font-editorial tabular-nums text-[40px] font-medium leading-none tracking-[-0.025em]"
          style={{ color: accentColor }}
        >
          {clamped.toFixed(1)}%
        </motion.span>
        <span className="mt-1.5 text-[10px] uppercase tracking-[0.16em] text-[var(--cm-ink-secondary)]">
          {sentiment === "positive" ? "Acclaim Index" : "Critical Index"}
        </span>
      </div>
    </div>
  );
}
