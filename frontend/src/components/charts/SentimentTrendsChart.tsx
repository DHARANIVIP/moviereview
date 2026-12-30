"use client";

import React, { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useReviews } from "@/context/ReviewContext";
import { cn } from "@/lib/utils";
import type { TrendPoint } from "@/types/sentiment";

function TrendsTooltip({
  active,
  payload,
  mode,
}: {
  active?: boolean;
  payload?: Array<{ payload: TrendPoint }>;
  mode: "volume" | "rate";
}) {
  if (!active || !payload?.length) return null;
  const pt = payload[0].payload;
  return (
    <div className="border border-[var(--cm-border-strong)] bg-[var(--cm-surface-elevated)] px-3.5 py-2.5 text-xs shadow-sm">
      <p className="border-b border-[var(--cm-border)] pb-1.5 font-medium uppercase tracking-[0.14em] text-[var(--cm-muted)]">
        {pt.label}
      </p>
      {mode === "volume" ? (
        <div className="mt-2 space-y-1 tabular-nums">
          <div className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-[var(--cm-ink-secondary)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#32886F]" />
              Positive
            </span>
            <span className="font-medium text-[var(--cm-ink)]">{pt.positive}</span>
          </div>
          <div className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-[var(--cm-ink-secondary)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#CB5050]" />
              Negative
            </span>
            <span className="font-medium text-[var(--cm-ink)]">{pt.negative}</span>
          </div>
          <div className="flex items-center justify-between gap-5 border-t border-[var(--cm-border)] pt-1 text-[var(--cm-muted)]">
            <span>Total</span>
            <span>{pt.total}</span>
          </div>
        </div>
      ) : (
        <div className="mt-2 tabular-nums">
          <div className="flex items-baseline gap-2">
            <span className="font-editorial text-lg font-medium text-[var(--cm-positive)]">
              {pt.positiveRate.toFixed(1)}%
            </span>
            <span className="text-[var(--cm-ink-secondary)]">positive share</span>
          </div>
          <p className="mt-0.5 text-[11px] text-[var(--cm-muted)]">
            {pt.positive} positive · {pt.negative} negative
          </p>
        </div>
      )}
    </div>
  );
}

export function SentimentTrendsChart() {
  const { trends } = useReviews();
  const [mode, setMode] = useState<"volume" | "rate">("volume");

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--cm-border)] pb-3">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--cm-muted)]">
            Plate 02 · Temporal Cadence
          </p>
          <h3 className="mt-1 font-editorial text-xl font-medium text-[var(--cm-ink)]">
            Sentiment Trends Over Time
          </h3>
        </div>

        <div className="flex items-center border border-[var(--cm-border)] text-[11px] uppercase tracking-[0.12em]">
          <button
            type="button"
            onClick={() => setMode("volume")}
            className={cn(
              "cursor-pointer px-3 py-1.5 transition-colors",
              mode === "volume"
                ? "bg-[var(--cm-ink)] text-[var(--cm-surface)]"
                : "text-[var(--cm-ink-secondary)] hover:text-[var(--cm-ink)]"
            )}
          >
            Volume
          </button>
          <button
            type="button"
            onClick={() => setMode("rate")}
            className={cn(
              "cursor-pointer border-l border-[var(--cm-border)] px-3 py-1.5 transition-colors",
              mode === "rate"
                ? "bg-[var(--cm-ink)] text-[var(--cm-surface)]"
                : "text-[var(--cm-ink-secondary)] hover:text-[var(--cm-ink)]"
            )}
          >
            Positive %
          </button>
        </div>
      </div>

      <div className="my-4 h-[310px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={trends}
            margin={{ top: 12, right: 12, left: -18, bottom: 4 }}
          >
            <defs>
              <linearGradient id="cmPosFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#32886F" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#32886F" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="cmNegFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#CB5050" stopOpacity={0.24} />
                <stop offset="95%" stopColor="#CB5050" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="cmAmberFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#EAB54A" stopOpacity={0.32} />
                <stop offset="95%" stopColor="#EAB54A" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid
              stroke="var(--cm-border)"
              strokeDasharray="2 4"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              tick={{ fill: "var(--cm-muted)", fontSize: 11 }}
              axisLine={{ stroke: "var(--cm-border)" }}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fill: "var(--cm-muted)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
              domain={mode === "rate" ? [0, 100] : [0, "auto"]}
              tickFormatter={(val) => (mode === "rate" ? `${val}%` : `${val}`)}
            />
            <Tooltip
              content={<TrendsTooltip mode={mode} />}
              cursor={{ stroke: "var(--cm-border-strong)", strokeDasharray: "3 3" }}
            />
            {mode === "volume" ? (
              <>
                <Area
                  type="monotone"
                  dataKey="positive"
                  name="Positive"
                  stroke="#32886F"
                  strokeWidth={2}
                  fill="url(#cmPosFill)"
                  animationDuration={750}
                  activeDot={{ r: 4, fill: "#32886F", stroke: "var(--cm-surface)", strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="negative"
                  name="Negative"
                  stroke="#CB5050"
                  strokeWidth={2}
                  fill="url(#cmNegFill)"
                  animationDuration={750}
                  activeDot={{ r: 4, fill: "#CB5050", stroke: "var(--cm-surface)", strokeWidth: 2 }}
                />
              </>
            ) : (
              <Area
                type="monotone"
                dataKey="positiveRate"
                name="Positive Share"
                stroke="#EAB54A"
                strokeWidth={2}
                fill="url(#cmAmberFill)"
                animationDuration={750}
                activeDot={{ r: 4, fill: "#EAB54A", stroke: "#151719", strokeWidth: 1.5 }}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cm-border)] pt-3.5 text-xs text-[var(--cm-ink-secondary)]">
        <div className="flex items-center gap-5">
          {mode === "volume" ? (
            <>
              <span className="flex items-center gap-2">
                <span className="h-[2px] w-4 bg-[#32886F]" />
                Positive reviews
              </span>
              <span className="flex items-center gap-2">
                <span className="h-[2px] w-4 bg-[#CB5050]" />
                Negative reviews
              </span>
            </>
          ) : (
            <span className="flex items-center gap-2">
              <span className="h-[2px] w-4 bg-[#EAB54A]" />
              Daily positive sentiment share (%)
            </span>
          )}
        </div>
        <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--cm-muted)]">
          Includes seed history + local entries
        </span>
      </div>
    </div>
  );
}
