"use client";

import React from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RocPoint } from "@/types/sentiment";

interface RocCurveChartProps {
  data: RocPoint[];
  auc: number;
}

function RocTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: RocPoint }>;
}) {
  if (!active || !payload?.length) return null;
  const pt = payload[0].payload;
  return (
    <div className="border border-[var(--cm-border-strong)] bg-[var(--cm-surface-elevated)] px-3.5 py-2.5 text-xs shadow-sm tabular-nums">
      <p className="border-b border-[var(--cm-border)] pb-1 font-medium uppercase tracking-[0.14em] text-[var(--cm-muted)]">
        Threshold {pt.threshold.toFixed(2)}
      </p>
      <div className="mt-1.5 space-y-1">
        <div className="flex justify-between gap-5">
          <span className="text-[var(--cm-ink-secondary)]">TPR (Recall)</span>
          <span className="font-medium text-[var(--cm-positive)]">
            {(pt.tpr * 100).toFixed(1)}%
          </span>
        </div>
        <div className="flex justify-between gap-5">
          <span className="text-[var(--cm-ink-secondary)]">FPR</span>
          <span className="font-medium text-[var(--cm-ink)]">
            {(pt.fpr * 100).toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
}

export function RocCurveChart({ data, auc }: RocCurveChartProps) {
  const chartData = data.map((d) => ({ ...d, baseline: d.fpr }));

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-end justify-between border-b border-[var(--cm-border)] pb-3">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--cm-muted)]">
            Figure 02 · Discrimination
          </p>
          <h3 className="mt-1 font-editorial text-xl font-medium text-[var(--cm-ink)]">
            ROC Curve
          </h3>
        </div>
        <span className="tabular-nums font-editorial text-xl font-medium text-[var(--cm-amber-ink)]">
          AUC {auc.toFixed(3)}
        </span>
      </div>

      <div className="my-4 h-[290px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 10, right: 14, left: -12, bottom: 8 }}
          >
            <defs>
              <linearGradient id="cmRocFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#EAB54A" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#EAB54A" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid
              stroke="var(--cm-border)"
              strokeDasharray="2 4"
            />
            <XAxis
              dataKey="fpr"
              type="number"
              domain={[0, 1]}
              tickFormatter={(v) => v.toFixed(1)}
              tick={{ fill: "var(--cm-muted)", fontSize: 11 }}
              axisLine={{ stroke: "var(--cm-border)" }}
              tickLine={false}
              label={{
                value: "False Positive Rate",
                position: "insideBottom",
                offset: -4,
                fill: "var(--cm-muted)",
                fontSize: 10,
              }}
            />
            <YAxis
              type="number"
              domain={[0, 1]}
              tickFormatter={(v) => v.toFixed(1)}
              tick={{ fill: "var(--cm-muted)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<RocTooltip />} />
            <Line
              type="linear"
              dataKey="baseline"
              stroke="var(--cm-border-strong)"
              strokeDasharray="4 4"
              dot={false}
              activeDot={false}
              strokeWidth={1.25}
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="tpr"
              stroke="#EAB54A"
              strokeWidth={2.2}
              fill="url(#cmRocFill)"
              animationDuration={800}
              activeDot={{ r: 4, fill: "#EAB54A", stroke: "#151719", strokeWidth: 1.5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cm-border)] pt-3.5 text-xs text-[var(--cm-ink-secondary)]">
        <span className="flex items-center gap-2">
          <span className="h-[2px] w-4 bg-[#EAB54A]" />
          Mock Classifier Curve
        </span>
        <span className="flex items-center gap-2">
          <span className="w-4 border-t border-dashed border-[var(--cm-border-strong)]" />
          Random Baseline (AUC 0.500)
        </span>
      </div>
    </div>
  );
}
