"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Film,
  List,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { ReviewDetailModal } from "@/components/history/ReviewDetailModal";
import {
  ActionButton,
  EmptyState,
  SectionHeading,
  SentimentMark,
} from "@/components/ui/EditorialPrimitives";
import { useReviews } from "@/context/ReviewContext";
import { exportHistoryToCsv } from "@/lib/csvExport";
import {
  cn,
  formatDateHeading,
  formatPercent,
  formatRelativeDateKey,
  formatShortDate,
  formatTime,
  truncateText,
} from "@/lib/utils";
import type { ReviewRecord, SentimentLabel } from "@/types/sentiment";

type ViewMode = "timeline" | "table";
type SortOption = "newest" | "oldest" | "confidence" | "movie";

function HistoryContent() {
  const searchParams = useSearchParams();
  const { reviews, deleteReview, resetDemoData, preferences } = useReviews();

  const [viewMode, setViewMode] = useState<ViewMode>(preferences.defaultHistoryView);
  const [search, setSearch] = useState("");
  const [sentimentFilter, setSentimentFilter] = useState<"all" | SentimentLabel>("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [page, setPage] = useState(1);
  const [selectedReview, setSelectedReview] = useState<ReviewRecord | null>(null);

  const pageSize = viewMode === "timeline" ? 6 : 8;

  useEffect(() => {
    setViewMode(preferences.defaultHistoryView);
  }, [preferences.defaultHistoryView]);

  useEffect(() => {
    const selectedId = searchParams.get("selected");
    if (selectedId) {
      const match = reviews.find((r) => r.id === selectedId);
      if (match) setSelectedReview(match);
    }
  }, [searchParams, reviews]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews
      .filter((r) => {
        if (sentimentFilter !== "all" && r.sentiment !== sentimentFilter) return false;
        if (q) {
          return (
            r.movieTitle.toLowerCase().includes(q) ||
            r.reviewText.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "newest") return b.analyzedAt.localeCompare(a.analyzedAt);
        if (sortBy === "oldest") return a.analyzedAt.localeCompare(b.analyzedAt);
        if (sortBy === "confidence") return b.confidence - a.confidence;
        return a.movieTitle.localeCompare(b.movieTitle);
      });
  }, [reviews, search, sentimentFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const groupedByDate = useMemo(() => {
    const groups = new Map<string, ReviewRecord[]>();
    for (const review of paged) {
      const key = formatRelativeDateKey(review.analyzedAt);
      const bucket = groups.get(key) ?? [];
      bucket.push(review);
      groups.set(key, bucket);
    }
    return Array.from(groups.entries());
  }, [paged]);

  const handleFilterChange = (next: "all" | SentimentLabel) => {
    setSentimentFilter(next);
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-[1380px] space-y-8 px-4 py-10 sm:px-6 sm:py-12 lg:px-10">
      <SectionHeading
        index="03"
        eyebrow="Archival Ledger · Local Storage"
        title="Review History"
        description="Browse analyzed movie reviews chronologically along a 35mm film-strip timeline or switch to a crisp tabular index."
        action={
          <div className="flex flex-wrap gap-2">
            <ActionButton
              variant="outline"
              size="sm"
              onClick={() => exportHistoryToCsv(filtered)}
              disabled={filtered.length === 0}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </ActionButton>
            {reviews.length === 0 && (
              <ActionButton variant="amber" size="sm" onClick={resetDemoData}>
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore Demo Archive</span>
              </ActionButton>
            )}
          </div>
        }
      />

      {/* Toolbar */}
      <div className="flex flex-col gap-4 border-b border-[var(--cm-border)] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--cm-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search film or quote…"
              className="w-full border border-[var(--cm-border)] bg-[var(--cm-surface-elevated)] py-2 pr-3 pl-9 text-sm text-[var(--cm-ink)] placeholder:text-[var(--cm-muted)] focus:border-[#EAB54A] focus:outline-none"
            />
          </div>

          <div className="inline-flex border border-[var(--cm-border)] p-0.5 text-[11px] uppercase tracking-[0.14em]">
            {(["all", "positive", "negative"] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleFilterChange(opt)}
                className={cn(
                  "cursor-pointer px-3 py-1.5 transition-colors",
                  sentimentFilter === opt
                    ? "bg-[var(--cm-ink)] text-[var(--cm-surface)]"
                    : "text-[var(--cm-ink-secondary)] hover:text-[var(--cm-ink)]"
                )}
              >
                {opt}
              </button>
            ))}
          </div>

          <select
            aria-label="Sort review history"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="border border-[var(--cm-border)] bg-[var(--cm-surface-elevated)] px-3 py-2 text-xs text-[var(--cm-ink)] focus:border-[#EAB54A] focus:outline-none"
          >
            <option value="newest">Sort: Newest first</option>
            <option value="oldest">Sort: Oldest first</option>
            <option value="confidence">Sort: Highest confidence</option>
            <option value="movie">Sort: Movie title (A–Z)</option>
          </select>
        </div>

        {/* View switch */}
        <div className="inline-flex self-start border border-[var(--cm-border)] p-0.5 text-[11px] uppercase tracking-[0.14em] lg:self-auto">
          <button
            type="button"
            onClick={() => {
              setViewMode("timeline");
              setPage(1);
            }}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 transition-colors",
              viewMode === "timeline"
                ? "bg-[#EAB54A] text-[#151719] font-medium"
                : "text-[var(--cm-ink-secondary)] hover:text-[var(--cm-ink)]"
            )}
          >
            <Film className="h-3.5 w-3.5" />
            <span>Timeline</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode("table");
              setPage(1);
            }}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 transition-colors",
              viewMode === "table"
                ? "bg-[#EAB54A] text-[#151719] font-medium"
                : "text-[var(--cm-ink-secondary)] hover:text-[var(--cm-ink)]"
            )}
          >
            <List className="h-3.5 w-3.5" />
            <span>Table</span>
          </button>
        </div>
      </div>

      {/* Results count */}
      <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-[var(--cm-muted)] tabular-nums">
        <span>
          Showing {paged.length} of {filtered.length} entries
        </span>
        <span>
          Page {safePage} / {totalPages}
        </span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Film className="h-10 w-10" strokeWidth={1.3} />}
          title="No Matching Reviews"
          description="Try clearing your search or sentiment filter, or analyze a new film review to add entries to the archive."
          action={
            <ActionButton
              variant="outline"
              onClick={() => {
                setSearch("");
                setSentimentFilter("all");
                setPage(1);
              }}
            >
              Reset Filters
            </ActionButton>
          }
        />
      ) : viewMode === "timeline" ? (
        /* Film-strip timeline view */
        <div className="space-y-12">
          {groupedByDate.map(([dateKey, entries]) => (
            <section key={dateKey} className="space-y-5">
              <div className="flex items-center gap-4">
                <h2 className="font-editorial text-xl font-medium text-[var(--cm-ink)] sm:text-2xl">
                  {formatDateHeading(entries[0].analyzedAt)}
                </h2>
                <span className="h-[1px] flex-1 bg-[var(--cm-border)]" />
                <span className="tabular-nums text-[11px] uppercase tracking-[0.16em] text-[var(--cm-muted)]">
                  {entries.length} {entries.length === 1 ? "frame" : "frames"}
                </span>
              </div>

              <div className="relative flex">
                {/* Vertical 35mm sprocket spine */}
                <div
                  aria-hidden="true"
                  className="hidden w-7 shrink-0 border-x border-[var(--cm-border-strong)] bg-[#151719] sm:block"
                >
                  <div className="film-sprockets-y h-full w-full opacity-35" />
                </div>

                {/* Frames list */}
                <div className="flex-1 divide-y divide-[var(--cm-border)] border border-[var(--cm-border)] sm:border-l-0">
                  {entries.map((review, index) => {
                    const isPos = review.sentiment === "positive";
                    return (
                      <article
                        key={review.id}
                        className="group relative flex flex-col justify-between gap-4 bg-[var(--cm-surface-elevated)] p-5 transition-colors hover:bg-[var(--cm-surface)] sm:flex-row sm:items-start sm:p-6"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute top-0 bottom-0 left-0 w-[3px]"
                          style={{
                            backgroundColor: isPos ? "#32886F" : "#CB5050",
                          }}
                        />

                        <div className="min-w-0 flex-1 space-y-2.5 pl-2">
                          <div className="flex flex-wrap items-center gap-3 text-[10px] uppercase tracking-[0.18em] text-[var(--cm-muted)] tabular-nums">
                            <span className="text-[var(--cm-amber-ink)]">
                              Frame {String(index + 1).padStart(2, "0")}A
                            </span>
                            <span>{formatTime(review.analyzedAt)}</span>
                            <span>{review.source === "mock" ? "Demo" : "API"}</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedReview(review)}
                            className="cursor-pointer text-left font-editorial text-2xl font-medium text-[var(--cm-ink)] transition-colors hover:text-[var(--cm-amber-ink)]"
                          >
                            {review.movieTitle}
                          </button>

                          <p className="max-w-3xl text-sm leading-relaxed text-[var(--cm-ink-secondary)]">
                            “{truncateText(review.reviewText, 210)}”
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-row items-center justify-between gap-4 pl-2 sm:flex-col sm:items-end sm:pl-0">
                          <div className="text-left sm:text-right">
                            <SentimentMark sentiment={review.sentiment} />
                            <p className="mt-1 tabular-nums font-editorial text-2xl font-medium text-[var(--cm-ink)]">
                              {formatPercent(review.confidence)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <ActionButton
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedReview(review)}
                            >
                              Inspect
                            </ActionButton>
                            <button
                              type="button"
                              onClick={() => deleteReview(review.id)}
                              aria-label={`Delete review for ${review.movieTitle}`}
                              className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[var(--cm-border)] text-[var(--cm-muted)] transition-colors hover:border-[var(--cm-negative)] hover:text-[var(--cm-negative)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </section>
          ))}
        </div>
      ) : (
        /* Table view */
        <div className="overflow-x-auto border border-[var(--cm-border)]">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--cm-border)] bg-[var(--cm-surface-elevated)] text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--cm-muted)]">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Movie</th>
                <th className="px-4 py-3">Review Excerpt</th>
                <th className="px-4 py-3">Sentiment</th>
                <th className="px-4 py-3 text-right">Confidence</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cm-border)]">
              {paged.map((review) => (
                <tr
                  key={review.id}
                  className="transition-colors hover:bg-[var(--cm-surface-elevated)]"
                >
                  <td className="whitespace-nowrap px-4 py-4 tabular-nums text-xs text-[var(--cm-muted)]">
                    <div>{formatShortDate(review.analyzedAt)}</div>
                    <div className="text-[11px]">{formatTime(review.analyzedAt)}</div>
                  </td>
                  <td className="px-4 py-4 font-editorial text-base font-medium text-[var(--cm-ink)]">
                    <button
                      type="button"
                      onClick={() => setSelectedReview(review)}
                      className="cursor-pointer text-left hover:text-[var(--cm-amber-ink)]"
                    >
                      {review.movieTitle}
                    </button>
                  </td>
                  <td className="max-w-sm px-4 py-4 text-xs leading-relaxed text-[var(--cm-ink-secondary)]">
                    {truncateText(review.reviewText, 96)}
                  </td>
                  <td className="px-4 py-4">
                    <SentimentMark sentiment={review.sentiment} />
                  </td>
                  <td className="px-4 py-4 text-right tabular-nums text-xs font-medium text-[var(--cm-ink)]">
                    {formatPercent(review.confidence)}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedReview(review)}
                        className="cursor-pointer border border-[var(--cm-border)] px-2.5 py-1 text-[11px] uppercase tracking-[0.12em] text-[var(--cm-ink)] hover:border-[var(--cm-ink)]"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteReview(review.id)}
                        aria-label={`Delete review for ${review.movieTitle}`}
                        className="cursor-pointer border border-[var(--cm-border)] p-1.5 text-[var(--cm-muted)] hover:border-[var(--cm-negative)] hover:text-[var(--cm-negative)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-[var(--cm-border)] pt-5">
          <ActionButton
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={safePage === 1}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Previous</span>
          </ActionButton>
          <span className="tabular-nums text-xs text-[var(--cm-ink-secondary)]">
            Page {safePage} of {totalPages}
          </span>
          <ActionButton
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={safePage === totalPages}
          >
            <span>Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </ActionButton>
        </div>
      )}

      <ReviewDetailModal
        review={selectedReview}
        onClose={() => setSelectedReview(null)}
        onDelete={deleteReview}
      />
    </div>
  );
}

export default function HistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1380px] px-4 py-16 text-sm text-[var(--cm-muted)] sm:px-6 lg:px-10">
          Loading review archive…
        </div>
      }
    >
      <HistoryContent />
    </Suspense>
  );
}
