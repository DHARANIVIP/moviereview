"use client";

import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { ML_PIPELINE_STAGES } from "@/data/mockMetrics";
import { cn } from "@/lib/utils";

export function PipelineDiagram() {
  const [activeId, setActiveId] = useState(ML_PIPELINE_STAGES[0].id);
  const activeStage =
    ML_PIPELINE_STAGES.find((stage) => stage.id === activeId) ??
    ML_PIPELINE_STAGES[0];

  return (
    <div className="space-y-6">
      {/* Horizontal interactive pipeline */}
      <div className="overflow-x-auto pb-2">
        <div className="flex min-w-[780px] items-stretch">
          {ML_PIPELINE_STAGES.map((stage, idx) => {
            const isActive = stage.id === activeId;
            return (
              <React.Fragment key={stage.id}>
                <button
                  type="button"
                  onClick={() => setActiveId(stage.id)}
                  className={cn(
                    "group relative flex flex-1 cursor-pointer flex-col justify-between border p-4 text-left transition-colors duration-150",
                    isActive
                      ? "border-[#EAB54A] bg-[var(--cm-amber-tint)]"
                      : "border-[var(--cm-border)] bg-[var(--cm-surface-elevated)] hover:border-[var(--cm-ink)]"
                  )}
                >
                  <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.18em]">
                    <span className="tabular-nums text-[var(--cm-amber-ink)]">
                      {stage.step}
                    </span>
                    <span className="text-[var(--cm-muted)]">{stage.shortLabel}</span>
                  </div>
                  <p className="mt-4 font-editorial text-lg font-medium leading-snug text-[var(--cm-ink)]">
                    {stage.title}
                  </p>
                  {isActive && (
                    <span className="mt-3 block h-[2px] w-full bg-[#EAB54A]" />
                  )}
                </button>

                {idx < ML_PIPELINE_STAGES.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="flex shrink-0 items-center px-2 text-[var(--cm-muted)]"
                  >
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Stage detail inspector */}
      <div className="grid grid-cols-1 gap-6 border border-[var(--cm-border)] bg-[var(--cm-surface-elevated)] p-6 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-6">
          <div className="flex items-center gap-2.5 text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--cm-amber-ink)]">
            <span className="tabular-nums">Stage {activeStage.step}</span>
            <span>·</span>
            <span>{activeStage.shortLabel}</span>
          </div>
          <h4 className="font-editorial text-2xl font-medium text-[var(--cm-ink)]">
            {activeStage.title}
          </h4>
          <p className="text-sm leading-relaxed text-[var(--cm-ink-secondary)]">
            {activeStage.description}
          </p>
          <p className="pt-1 font-mono text-[11px] text-[var(--cm-muted)]">
            Spec: {activeStage.spec}
          </p>
        </div>

        <div className="flex flex-col justify-center border-t border-[var(--cm-border)] pt-4 lg:col-span-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--cm-muted)]">
            Illustrative Intermediate Artifact
          </span>
          <pre className="mt-2.5 overflow-x-auto border border-[var(--cm-border)] bg-[var(--cm-surface)] p-4 font-mono text-xs leading-relaxed text-[var(--cm-ink)]">
            {activeStage.exampleOutput}
          </pre>
        </div>
      </div>
    </div>
  );
}
