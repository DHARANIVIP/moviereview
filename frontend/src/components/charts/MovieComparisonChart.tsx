"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useReviews } from "@/context/ReviewContext";
import type { MovieComparisonPoint } from "@/types/sentiment";

function MovieTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: MovieComparisonPoint }>;
}) {
  if (!active || !payload?.length) return null;
  const movie = payload[0].payload;
  return (
    <div className="border border-[var(--cm-border-strong)] bg-[var(--cm-surface-elevated)] px-3.5 py-2.5 text-xs shadow-sm">
      <p className="border-b border-[var(--cm-border)] pb-1.5 font-editorial text-sm font-medium text-[var(--cm-ink)]">
        {movie.movieTitle}
      </p>
      <div className="mt-2 space-y-1 tabular-nums">
        <div className="flex justify-between gap-6">
          <span className="text-[var(--cm-positive)]">Positive</span>
          <span className="font-medium text-[var(--cm-ink)]">{movie.positive}</span>
        </div>
        <div className="flex justify-between gap-6">
          <span className="text-[var(--cm-negative)]">Negative</span>
          <span className="font-medium text-[var(--cm-ink)]">{movie.negative}</span>
        </div>
        <div className="flex justify-between gap-6 border-t border-[var(--cm-border)] pt-1 text-[var(--cm-ink-secondary)]">
          <span>Avg. Confidence</span>
          <span>{movie.avgConfidence.toFixed(1)}%</span>
        </div>
      </div>
    </div>
  );
}

export function MovieComparisonChart() {
  const { movieComparison } = useReviews();

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-baseline justify-between border-b border-[var(--cm-border)] pb-3">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--cm-muted)]">
            Plate 03 · Title Index
          </p>
          <h3 className="mt-1 font-editorial text-xl font-medium text-[var(--cm-ink)]">
            Movie-Wise Sentiment Comparison
          </h3>
        </div>
        <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--cm-muted)]">
          Top Titles
        </span>
      </div>

      <div className="my-4 h-[300px] w-full">
        {movieComparison.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={movieComparison}
              layout="vertical"
              margin={{ top: 6, right: 16, left: 6, bottom: 4 }}
              barSize={14}
            >
              <CartesianGrid
                stroke="var(--cm-border)"
                strokeDasharray="2 4"
                horizontal={false}
              />
              <XAxis
                type="number"
                allowDecimals={false}
                tick={{ fill: "var(--cm-muted)", fontSize: 11 }}
                axisLine={{ stroke: "var(--cm-border)" }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="shortTitle"
                width={122}
                tick={{ fill: "var(--cm-ink)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={<MovieTooltip />}
                cursor={{ fill: "var(--cm-surface-sunken)", opacity: 0.65 }}
              />
              <Bar
                dataKey="positive"
                stackId="a"
                fill="#32886F"
                name="Positive"
                animationDuration={650}
              />
              <Bar
                dataKey="negative"
                stackId="a"
                fill="#CB5050"
                name="Negative"
                animationDuration={650}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[var(--cm-ink-secondary)]">
            Analyze reviews to compare titles.
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-[var(--cm-border)] pt-3.5 text-xs text-[var(--cm-ink-secondary)]">
        <div className="flex items-center gap-5">
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 bg-[#32886F]" />
            Acclaimed
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 bg-[#CB5050]" />
            Critical
          </span>
        </div>
        <span className="tabular-nums text-[11px] uppercase tracking-[0.12em] text-[var(--cm-muted)]">
          Ranked by review volume
        </span>
      </div>
    </div>
  );
}
