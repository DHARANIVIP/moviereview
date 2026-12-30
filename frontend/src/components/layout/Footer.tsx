import React from "react";
import Link from "next/link";
import { CineMoodLogo } from "@/components/navigation/Navbar";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-[var(--cm-border)] bg-[var(--cm-surface)]">
      <div className="mx-auto max-w-[1380px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="space-y-3">
            <CineMoodLogo />
            <p className="max-w-md text-xs leading-relaxed text-[var(--cm-ink-secondary)]">
              An editorial analytics workspace for film criticism sentiment. All
              predictions and evaluation metrics displayed here operate on
              client-side demonstration data until the Python ML backend is
              connected.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-[var(--cm-ink-secondary)]">
            <Link href="/" className="transition-colors hover:text-[var(--cm-ink)]">
              Overview
            </Link>
            <Link
              href="/analyzer"
              className="transition-colors hover:text-[var(--cm-ink)]"
            >
              Analyze
            </Link>
            <Link
              href="/bulk-analysis"
              className="transition-colors hover:text-[var(--cm-ink)]"
            >
              Bulk Analysis
            </Link>
            <Link
              href="/history"
              className="transition-colors hover:text-[var(--cm-ink)]"
            >
              History
            </Link>
            <Link
              href="/model-insights"
              className="transition-colors hover:text-[var(--cm-ink)]"
            >
              Model Insights
            </Link>
            <Link
              href="/settings"
              className="transition-colors hover:text-[var(--cm-ink)]"
            >
              Settings
            </Link>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-[var(--cm-border)] pt-5 text-[11px] uppercase tracking-[0.14em] text-[var(--cm-muted)] sm:flex-row sm:items-center sm:justify-between">
          <span>CineMood · Issue 01 · Cinema Sentiment Intelligence</span>
          <span>Mock Frontend Preview · API-Ready Architecture</span>
        </div>
      </div>
    </footer>
  );
}
