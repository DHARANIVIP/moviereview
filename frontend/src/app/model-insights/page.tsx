"use client";

import React from "react";
import { ConfusionMatrix } from "@/components/model-insights/ConfusionMatrix";
import {
  DatasetDistributionChart,
  TrainTestComparisonChart,
} from "@/components/model-insights/DatasetCharts";
import { PipelineDiagram } from "@/components/model-insights/PipelineDiagram";
import { RocCurveChart } from "@/components/model-insights/RocCurveChart";
import { SectionHeading } from "@/components/ui/EditorialPrimitives";
import { MOCK_MODEL_METRICS } from "@/data/mockMetrics";
import { cn, formatPercent } from "@/lib/utils";

export default function ModelInsightsPage() {
  const m = MOCK_MODEL_METRICS;

  const kpis = [
    { label: "Accuracy", value: formatPercent(m.accuracy), note: "Overall correct rate" },
    { label: "Precision", value: formatPercent(m.precision), note: "Positive predictive value" },
    { label: "Recall", value: formatPercent(m.recall), note: "True positive sensitivity" },
    { label: "F1-Score", value: formatPercent(m.f1Score), note: "Harmonic mean (P · R)" },
  ];

  const posFeatures = m.topFeatures.filter((f) => f.polarity === "positive");
  const negFeatures = m.topFeatures.filter((f) => f.polarity === "negative");

  return (
    <div className="mx-auto max-w-[1380px] space-y-12 px-4 py-10 sm:px-6 sm:py-12 lg:px-10">
      {/* Research report masthead */}
      <div className="relative overflow-hidden border border-[var(--cm-border)] bg-[#151719] text-[#F5F3EE]">
        <img
          src="/images/cinema-facade.jpg"
          alt="Minimalist arthouse cinema facade at twilight with warm amber reflections"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#151719]/96 via-[#151719]/85 to-[#151719]/55"
        />
        <div aria-hidden="true" className="cinema-grain absolute inset-0" />

        <div className="relative space-y-4 p-6 sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-[#F5F3EE]/70">
            <span className="flex items-center gap-2.5">
              <span className="tabular-nums text-[#EAB54A]">Report 04</span>
              <span className="h-[1px] w-5 bg-[#F5F3EE]/30" />
              <span>Model Evaluation &amp; Methodology</span>
            </span>
            <span className="tabular-nums text-[#EAB54A]">Mock Snapshot · {m.lastUpdated}</span>
          </div>

          <h1 className="max-w-3xl font-editorial text-3xl font-medium leading-[1.08] tracking-[-0.02em] text-[#F5F3EE] sm:text-5xl">
            Binary Sentiment Classification:{" "}
            <span className="italic text-[#EAB54A]">TF-IDF &amp; Logistic Regression</span>
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-[#F5F3EE]/78">
            A structured technical overview documenting preprocessing assumptions,
            vectorization geometry, calibration metrics, and error behavior for
            the planned CineMood Python machine learning service.
          </p>

          <div className="pt-2">
            <div
              role="note"
              className="border-l-2 border-[#EAB54A] bg-[#EAB54A]/12 px-4 py-3 text-xs leading-relaxed text-[#F5F3EE]/85"
            >
              <span className="mr-1.5 font-semibold uppercase tracking-[0.12em] text-[#EAB54A]">
                Mock Evaluation Data:
              </span>
              <span>{m.disclaimer}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Horizontal KPI Strip */}
      <section aria-label="Core evaluation metrics">
        <div className="grid grid-cols-2 divide-y divide-[var(--cm-border)] border-y border-[var(--cm-border)] bg-[var(--cm-surface-elevated)] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {kpis.map((item, idx) => (
            <div
              key={item.label}
              className="p-6 odd:border-r odd:border-[var(--cm-border)] lg:odd:border-r-0"
            >
              <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-[var(--cm-muted)]">
                <span>{item.label}</span>
                <span className="tabular-nums">0{idx + 1}</span>
              </div>
              <p className="mt-3 font-editorial tabular-nums text-4xl font-medium text-[var(--cm-ink)]">
                {item.value}
              </p>
              <p className="mt-1.5 text-xs text-[var(--cm-ink-secondary)]">
                {item.note} · Mock
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive ML Pipeline */}
      <section className="space-y-6">
        <SectionHeading
          index="01"
          eyebrow="Architecture"
          title="Visual Machine Learning Pipeline"
          description="Select any stage below to inspect its transformation role, specification, and illustrative intermediate artifact."
        />
        <PipelineDiagram />
      </section>

      {/* Confusion matrix & ROC curve */}
      <section className="space-y-6">
        <SectionHeading
          index="02"
          eyebrow="Diagnostic Figures (Mock Data)"
          title="Error Analysis &amp; Discrimination"
        />
        <div className="grid grid-cols-1 gap-10 border-b border-[var(--cm-border)] pb-12 lg:grid-cols-12 lg:gap-0">
          <div className="lg:col-span-6 lg:border-r lg:border-[var(--cm-border)] lg:pr-10">
            <ConfusionMatrix data={m.confusionMatrix} />
          </div>
          <div className="lg:col-span-6 lg:pl-10">
            <RocCurveChart data={m.rocCurve} auc={m.rocAuc} />
          </div>
        </div>
      </section>

      {/* Dataset distribution & train/test comparison */}
      <section className="space-y-6">
        <SectionHeading
          index="03"
          eyebrow="Corpus &amp; Generalization (Mock Data)"
          title="Dataset Distribution &amp; Split Comparison"
        />
        <div className="grid grid-cols-1 gap-10 border-b border-[var(--cm-border)] pb-12 lg:grid-cols-12 lg:gap-0">
          <div className="lg:col-span-5 lg:border-r lg:border-[var(--cm-border)] lg:pr-10">
            <DatasetDistributionChart data={m.datasetDistribution} />
          </div>
          <div className="lg:col-span-7 lg:pl-10">
            <TrainTestComparisonChart data={m.splitComparison} />
          </div>
        </div>
      </section>

      {/* Learned lexical weights */}
      <section className="space-y-6">
        <SectionHeading
          index="04"
          eyebrow="Interpretability (Mock Weights)"
          title="Highest-Weighted TF-IDF Coefficients"
          description="Illustrative linear coefficients showing which vocabulary tokens push log-odds most strongly toward acclaim or pan."
        />

        <div className="grid grid-cols-1 divide-y divide-[var(--cm-border)] border border-[var(--cm-border)] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          {[
            { heading: "Positive Coefficients", items: posFeatures, pos: true },
            { heading: "Negative Coefficients", items: negFeatures, pos: false },
          ].map((col) => (
            <div key={col.heading} className="p-6">
              <h3
                className={cn(
                  "mb-4 text-[11px] font-medium uppercase tracking-[0.18em]",
                  col.pos ? "text-[var(--cm-positive)]" : "text-[var(--cm-negative)]"
                )}
              >
                {col.heading}
              </h3>
              <div className="space-y-3.5">
                {col.items.map((item) => {
                  const pct = Math.min(100, (Math.abs(item.coefficient) / 5.2) * 100);
                  return (
                    <div key={item.term} className="space-y-1.5">
                      <div className="flex items-baseline justify-between text-sm">
                        <span className="font-mono text-[13px] text-[var(--cm-ink)]">
                          {item.term}
                        </span>
                        <span className="tabular-nums text-xs text-[var(--cm-ink-secondary)]">
                          {item.coefficient > 0 ? "+" : ""}
                          {item.coefficient.toFixed(2)} · {item.frequency.toLocaleString()} docs
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[var(--cm-surface-sunken)]">
                        <div
                          className={cn(
                            "h-full",
                            col.pos ? "bg-[#32886F]" : "bg-[#CB5050]"
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
