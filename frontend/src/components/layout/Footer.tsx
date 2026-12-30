import React from "react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-[var(--cm-border)] bg-[var(--cm-surface)]">
      <div className="cm-container flex flex-col items-center justify-between gap-3 py-6 text-[14px] text-[var(--cm-ink-secondary)] sm:flex-row">
        <div className="text-center sm:text-left">
          <span className="font-medium text-[var(--cm-ink)]">CineMood</span>
          <span className="mx-2 text-[var(--cm-border-strong)]">·</span>
          <span>Movie Review Sentiment Analysis</span>
          <span className="mx-2 text-[var(--cm-border-strong)]">·</span>
          <span>Powered by TF-IDF &amp; Logistic Regression</span>
        </div>
        <Link
          href="/model-insights"
          className="shrink-0 font-medium text-[var(--cm-ink-secondary)] underline-offset-4 transition-colors hover:text-[#EAB54A] hover:underline"
        >
          Model Insights
        </Link>
      </div>
    </footer>
  );
}
