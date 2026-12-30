"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MovieComparisonChart } from "@/components/charts/MovieComparisonChart";
import { SentimentBalanceBars } from "@/components/charts/SentimentBalanceBars";
import { SentimentDistributionRing } from "@/components/charts/SentimentDistributionRing";
import { SentimentTrendsChart } from "@/components/charts/SentimentTrendsChart";
import { HeroSection } from "@/components/dashboard/HeroSection";
import { RecentFilmStrip } from "@/components/dashboard/RecentFilmStrip";
import { StatsStrip } from "@/components/dashboard/StatsStrip";
import { DemoNotice, SectionHeading } from "@/components/ui/EditorialPrimitives";

export default function OverviewPage() {
  return (
    <div>
      {/* Full-bleed editorial hero */}
      <HeroSection />

      {/* Horizontal statistical strip divided by thin vertical lines */}
      <StatsStrip />

      {/* Main editorial analytics body */}
      <div className="mx-auto max-w-[1380px] space-y-14 px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
        <DemoNotice
          label="Preview Workspace"
          message="Displayed statistics and sentiment predictions use curated mock data persisted locally in your browser. Model accuracy reflects a mock evaluation benchmark until the live Python backend is connected."
        />

        {/* Asymmetrical Analytics Section */}
        <section aria-label="Sentiment analytics overview" className="space-y-8">
          <SectionHeading
            index="01"
            eyebrow="Editorial Analytics"
            title="Critical Reception & Polarity"
            description="An asymmetrical look at how film sentiment distributes across the corpus, shifts over time, and concentrates across individual releases."
            action={
              <Link
                href="/bulk-analysis"
                className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-[var(--cm-ink)] transition-colors hover:text-[var(--cm-amber-ink)]"
              >
                <span>Analyze CSV Batch</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            }
          />

          {/* Row A: 5 / 7 asymmetrical split */}
          <div className="grid grid-cols-1 gap-10 border-b border-[var(--cm-border)] pb-12 lg:grid-cols-12 lg:gap-0">
            <div className="lg:col-span-5 lg:border-r lg:border-[var(--cm-border)] lg:pr-10">
              <SentimentDistributionRing />
            </div>
            <div className="lg:col-span-7 lg:pl-10">
              <SentimentTrendsChart />
            </div>
          </div>

          {/* Row B: 7 / 5 asymmetrical split */}
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-0">
            <div className="lg:col-span-7 lg:border-r lg:border-[var(--cm-border)] lg:pr-10">
              <MovieComparisonChart />
            </div>
            <div className="lg:col-span-5 lg:pl-10">
              <SentimentBalanceBars />
            </div>
          </div>
        </section>

        {/* Editorial Film Feature Interlude */}
        <section className="grid grid-cols-1 items-center gap-8 border-y border-[var(--cm-border)] py-10 lg:grid-cols-12">
          <div className="overflow-hidden border border-[var(--cm-border)] lg:col-span-5">
            <img
              src="/images/film-loupe.jpg"
              alt="Vintage 35mm film strips and brass loupe on dark matte slate"
              className="aspect-[16/9] w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
            />
          </div>
          <div className="space-y-4 lg:col-span-7 lg:pl-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--cm-amber-ink)]">
              02 · Closer Inspection
            </p>
            <h2 className="font-editorial text-2xl font-medium leading-snug text-[var(--cm-ink)] sm:text-3xl">
              From single-sentence impressions to full festival dispatches.
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-[var(--cm-ink-secondary)]">
              Inspect word-level polarity contributions inside the split-screen
              Sentiment Analyzer, or upload a CSV dataset to score dozens of
              audience reviews in one document-processing session.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/analyzer"
                className="inline-flex items-center gap-2 rounded-[2px] border border-[var(--cm-ink)] bg-[var(--cm-ink)] px-4 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-[var(--cm-surface)] transition-opacity hover:opacity-90"
              >
                Open Analyzer Studio
              </Link>
              <Link
                href="/model-insights"
                className="inline-flex items-center gap-2 rounded-[2px] border border-[var(--cm-border-strong)] px-4 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-[var(--cm-ink)] transition-colors hover:border-[var(--cm-ink)]"
              >
                Inspect Pipeline
              </Link>
            </div>
          </div>
        </section>

        {/* Film-strip recently analyzed reviews */}
        <RecentFilmStrip />
      </div>
    </div>
  );
}
