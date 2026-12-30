import React from "react";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-[var(--cm-border)] bg-[var(--cm-surface)]">
      <div className="cm-container py-6 text-center text-[14px] text-[var(--cm-ink-secondary)]">
        <span className="font-medium text-[var(--cm-ink)]">CineMood</span>
        <span className="mx-2 text-[var(--cm-border-strong)]">·</span>
        <span>Movie Review Sentiment Analysis</span>
        <span className="mx-2 text-[var(--cm-border-strong)]">·</span>
        <span>Powered by TF-IDF &amp; Logistic Regression</span>
      </div>
    </footer>
  );
}
