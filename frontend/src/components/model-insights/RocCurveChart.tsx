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
    <div className="rounded-[4px] border border-white/15 bg-[#16181b]/95 px-3.5 py-2.5 text-[13px] shadow-lg backdrop-blur-md tabular-nums">
      <p className="border-b border-white/10 pb-1 font-medium text-[#F5F5F5]">
        Threshold {pt.threshold.toFixed(2)}
      </p>
      <div className="mt-1.5 space-y-1">
        <div className="flex justify-between gap-6">
          <span className="text-[#A1A1AA]">TPR</span>
          <span className="font-medium text-emerald-300">
            {(pt.tpr * 100).toFixed(1)}%
          </span>
        </div>
        <div className="flex justify-between gap-6">
          <span className="text-[#A1A1AA]">FPR</span>
          <span className="font-medium text-[#F5F5F5]">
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
      <div className="flex items-baseline justify-between border-b border-white/10 pb-3.5">
        <h2 className="font-editorial text-[22px] font-medium text-[#F5F5F5] sm:text-[24px]">
          ROC Curve
        </h2>
        <span className="tabular-nums text-[15px] font-medium text-[#EAB54A]">
          AUC {auc.toFixed(3)}
        </span>
      </div>

      <div className="my-6 h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 10, right: 14, left: -14, bottom: 18 }}
          >
            <defs>
              <linearGradient id="rocAmberGlow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#EAB54A" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#EAB54A" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid
              stroke="rgba(255,255,255,0.06)"
              strokeDasharray="3 3"
            />
            <XAxis
              dataKey="fpr"
              type="number"
              domain={[0, 1]}
              tickFormatter={(v) => v.toFixed(1)}
              tick={{ fill: "#8E8E93", fontSize: 12 }}
              axisLine={{ stroke: "rgba(255,255,255,0.12)" }}
              tickLine={false}
              label={{
                value: "False Positive Rate",
                position: "insideBottom",
                offset: -12,
                fill: "#8E8E93",
                fontSize: 12,
              }}
            />
            <YAxis
              type="number"
              domain={[0, 1]}
              tickFormatter={(v) => v.toFixed(1)}
              tick={{ fill: "#8E8E93", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<RocTooltip />} />
            <Line
              type="linear"
              dataKey="baseline"
              stroke="rgba(255,255,255,0.22)"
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
              strokeWidth={2}
              fill="url(#rocAmberGlow)"
              animationDuration={600}
              activeDot={{
                r: 4,
                fill: "#EAB54A",
                stroke: "#101113",
                strokeWidth: 2,
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3.5 text-[13px] text-[#A1A1AA]">
        <span className="flex items-center gap-2">
          <span className="h-[2px] w-4 bg-[#EAB54A]" />
          Model Curve
        </span>
        <span className="flex items-center gap-2">
          <span className="w-4 border-t border-dashed border-white/30" />
          Baseline (0.500)
        </span>
      </div>
    </div>
  );
}
