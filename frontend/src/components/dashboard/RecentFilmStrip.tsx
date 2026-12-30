"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useReviews } from "@/context/ReviewContext";
import { formatShortDate, truncateText } from "@/lib/utils";
import { SentimentMark } from "@/components/ui/EditorialPrimitives";

export function RecentFilmStrip() {
  const { reviews } = useReviews();
  const recent = reviews.slice(0, 6);

  return (
    <section aria-label="Recently analyzed reviews" className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-[var(--cm-border)] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--cm-muted)]">
            <span className="tabular-nums text-[var(--cm-amber-ink)]">03</span>
            <span className="h-[1px] w-5 bg-[var(--cm-border-strong)]" />
            <span>Contact Sheet · Latest Dispatches</span>
          </div>
          <h2 className="mt-1.5 font-editorial text-2xl font-medium tracking-[-0.015em] text-[var(--cm-ink)] sm:text-[28px]">
            Recently Analyzed Reviews
          </h2>
        </div>
        <Link
          href="/history"
          className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-[var(--cm-ink)] transition-colors hover:text-[var(--cm-amber-ink)]"
        >
          <span>Open Full Archive</span>
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </Link>
      </div>

      {/* Horizontal 35mm film strip */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[880px] border border-[var(--cm-border-strong)] bg-[#151719] text-[#F5F3EE]">
          {/* Top sprocket rail */}
          <div className="flex h-6 items-center border-b border-[#2c3035] px-2">
            <div className="h-3 w-full opacity-90 film-sprockets-x" style={{ backgroundImage: "repeating-linear-gradient(to right, transparent 0px, transparent 10px, #F5F3EE 10px, #F5F3EE 22px, transparent 22px, transparent 38px)", backgroundSize: "38px 7px", opacity: 0.22 }} />
          </div>

          {/* Frames */}
          <div className="grid grid-cols-3 divide-x divide-[#2c3035] lg:grid-cols-6">
            {recent.length > 0 ? (
              recent.map((review, index) => {
                const isPos = review.sentiment === "positive";
                return (
                  <Link
                    key={review.id}
                    href={`/history?selected=${encodeURIComponent(review.id)}`}
                    className="group relative flex min-h-[250px] flex-col justify-between p-4 transition-colors duration-200 hover:bg-[#1e2125]"
                  >
                    {/* Top accent hairline */}
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-[2px] opacity-80 transition-opacity group-hover:opacity-100"
                      style={{
                        backgroundColor: isPos ? "#32886F" : "#CB5050",
                      }}
                    />

                    <div>
                      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[#EAB54A]/85 tabular-nums">
                        <span>{String(index + 1).padStart(2, "0")}A</span>
                        <span className="text-[#858585]">
                          {formatShortDate(review.analyzedAt)}
                        </span>
                      </div>

                      <h3 className="mt-3 font-editorial text-lg font-medium leading-snug text-[#F5F3EE] transition-colors group-hover:text-[#EAB54A]">
                        {review.movieTitle}
                      </h3>

                      <p className="mt-2.5 text-xs leading-relaxed text-[#F5F3EE]/70">
                        “{truncateText(review.reviewText, 108)}”
                      </p>
                    </div>

                    <div className="mt-5 border-t border-[#2c3035] pt-3">
                      <SentimentMark
                        sentiment={review.sentiment}
                        confidence={review.confidence}
                        className="text-[10px]"
                      />
                    </div>
                  </Link>
                );
              })
            ) : (
              <div className="col-span-6 py-16 text-center text-sm text-[#F5F3EE]/60">
                No reviews recorded yet. Analyze your first film review to populate
                the contact sheet.
              </div>
            )}
          </div>

          {/* Bottom sprocket rail */}
          <div className="flex h-6 items-center border-t border-[#2c3035] px-2">
            <div className="h-3 w-full" style={{ backgroundImage: "repeating-linear-gradient(to right, transparent 0px, transparent 10px, #F5F3EE 10px, #F5F3EE 22px, transparent 22px, transparent 38px)", backgroundSize: "38px 7px", opacity: 0.22 }} />
          </div>
        </div>
      </div>

      <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--cm-muted)]">
        CineMood Safety Film 400 · Select any frame to inspect full lexical
        breakdown
      </p>
    </section>
  );
}
