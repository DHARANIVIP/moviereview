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
import { useTheme } from "@/context/ThemeContext";
import type { ModelEvaluationMetrics } from "@/types/sentiment";

export function DatasetDistributionChart({
  data,
}: {
  data: ModelEvaluationMetrics["datasetDistribution"];
}) {
  return (
    <div className="flex h-full flex-col justify-between">
      <div className="border-b border-[var(--cm-border)] pb-3">
        <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--cm-muted)]">
          Figure 03 · Corpus Balance
        </p>
        <h3 className="mt-1 font-editorial text-xl font-medium text-[var(--cm-ink)]">
          Dataset Distribution
        </h3>
      </div>

      <div className="my-4 h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 10, right: 12, left: -8, bottom: 4 }}
            barSize={32}
          >
            <CartesianGrid
              stroke="var(--cm-border)"
              strokeDasharray="2 4"
              vertical={false}
            />
            <XAxis
              dataKey="split"
              tick={{ fill: "var(--cm-ink)", fontSize: 12 }}
              axisLine={{ stroke: "var(--cm-border)" }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "var(--cm-muted)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
            />
            <Tooltip
              cursor={{ fill: "var(--cm-surface-sunken)", opacity: 0.6 }}
              contentStyle={{
                backgroundColor: "var(--cm-surface-elevated)",
                borderColor: "var(--cm-border-strong)",
                borderRadius: 0,
                fontSize: 12,
                color: "var(--cm-ink)",
              }}
            />
            <Bar dataKey="positive" stackId="s" fill="#32886F" name="Positive" />
            <Bar dataKey="negative" stackId="s" fill="#CB5050" name="Negative" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-3 divide-x divide-[var(--cm-border)] border-t border-[var(--cm-border)] pt-3.5 text-xs tabular-nums">
        {data.map((d) => (
          <div key={d.split} className="px-3 first:pl-0 last:pr-0">
            <span className="block text-[10px] uppercase tracking-[0.16em] text-[var(--cm-muted)]">
              {d.split}
            </span>
            <span className="mt-0.5 block font-medium text-[var(--cm-ink)]">
              {d.total.toLocaleString()} rows
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TrainTestComparisonChart({
  data,
}: {
  data: ModelEvaluationMetrics["splitComparison"];
}) {
  const { theme } = useTheme();
  const trainColor = theme === "dark" ? "#F5F3EE" : "#151719";

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="border-b border-[var(--cm-border)] pb-3">
        <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--cm-muted)]">
          Figure 04 · Generalization
        </p>
        <h3 className="mt-1 font-editorial text-xl font-medium text-[var(--cm-ink)]">
          Training vs. Testing Comparison
        </h3>
      </div>

      <div className="my-4 h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
            barGap={4}
            barSize={16}
          >
            <CartesianGrid
              stroke="var(--cm-border)"
              strokeDasharray="2 4"
              vertical={false}
            />
            <XAxis
              dataKey="metric"
              tick={{ fill: "var(--cm-ink)", fontSize: 11 }}
              axisLine={{ stroke: "var(--cm-border)" }}
              tickLine={false}
            />
            <YAxis
              domain={[80, 100]}
              tickFormatter={(v) => `${v}%`}
              tick={{ fill: "var(--cm-muted)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              formatter={(value) => `${Number(value).toFixed(1)}%`}
              cursor={{ fill: "var(--cm-surface-sunken)", opacity: 0.6 }}
              contentStyle={{
                backgroundColor: "var(--cm-surface-elevated)",
                borderColor: "var(--cm-border-strong)",
                borderRadius: 0,
                fontSize: 12,
                color: "var(--cm-ink)",
              }}
            />
            <Bar dataKey="training" fill={trainColor} name="Training" />
            <Bar dataKey="testing" fill="#EAB54A" name="Testing" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex items-center justify-between border-t border-[var(--cm-border)] pt-3.5 text-xs text-[var(--cm-ink-secondary)]">
        <div className="flex items-center gap-5">
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 bg-[var(--cm-ink)]" />
            Training split
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 bg-[#EAB54A]" />
            Testing split
          </span>
        </div>
        <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--cm-muted)]">
          Δ ~3.3% gap
        </span>
      </div>
    </div>
  );
}
