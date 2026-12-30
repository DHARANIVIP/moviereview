"use client";

import React, { useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowUpDown,
  BookmarkPlus,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Play,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { BulkSummaryStrip } from "@/components/bulk-analysis/BulkSummaryStrip";
import {
  ActionButton,
  DemoNotice,
  EmptyState,
  SectionHeading,
  SentimentMark,
} from "@/components/ui/EditorialPrimitives";
import { useReviews } from "@/context/ReviewContext";
import {
  exportBulkResultsToCsv,
  generateSampleBulkCsv,
  triggerCsvDownload,
} from "@/lib/csvExport";
import { cn, formatPercent, generateId, parseCsvLine, truncateText } from "@/lib/utils";
import { analyzeReview } from "@/services/sentimentService";
import type { BulkAnalysisItem, SentimentLabel } from "@/types/sentiment";

type SortKey = "movie" | "sentiment" | "confidence";

export default function BulkAnalysisPage() {
  const { addBulkReviews } = useReviews();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [items, setItems] = useState<BulkAnalysisItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [savedBatch, setSavedBatch] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterSentiment, setFilterSentiment] = useState<"all" | SentimentLabel>("all");
  const [sortKey, setSortKey] = useState<SortKey>("confidence");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const parseCsvText = (raw: string, name: string) => {
    setError(null);
    setSavedBatch(false);

    const lines = raw
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      setError("CSV file must include a header row and at least one review row.");
      return;
    }

    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const reviewIdx = headers.findIndex((h) =>
      ["review", "review_text", "text", "comment", "body", "content"].includes(h)
    );
    const titleIdx = headers.findIndex((h) =>
      ["movie_title", "movie", "title", "film", "name"].includes(h)
    );

    if (reviewIdx === -1) {
      setError(
        'Could not locate a review text column. Include a header such as "review_text" or "review".'
      );
      return;
    }

    const parsed: BulkAnalysisItem[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cells = parseCsvLine(lines[i]);
      const reviewText = (cells[reviewIdx] ?? "").trim();
      if (!reviewText) continue;
      const movieTitle =
        titleIdx !== -1 && cells[titleIdx]?.trim()
          ? cells[titleIdx].trim()
          : `Film Entry ${i}`;
      parsed.push({
        id: generateId("row"),
        movieTitle,
        reviewText,
        status: "pending",
      });
    }

    if (parsed.length === 0) {
      setError("No valid review rows were found in this CSV file.");
      return;
    }

    setFileName(name);
    setItems(parsed);
    setUploadProgress(100);
  };

  const handleFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith(".csv") && file.type !== "text/csv") {
      setError("Please upload a valid .csv document.");
      return;
    }
    setUploadProgress(20);
    const reader = new FileReader();
    reader.onprogress = (ev) => {
      if (ev.lengthComputable) {
        setUploadProgress(Math.min(90, Math.round((ev.loaded / ev.total) * 90)));
      }
    };
    reader.onload = () => {
      parseCsvText(String(reader.result ?? ""), file.name);
    };
    reader.onerror = () => {
      setError("Failed to read the uploaded file. Please try again.");
      setUploadProgress(0);
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) handleFile(dropped);
  };

  const handleLoadSample = () => {
    const sample = generateSampleBulkCsv();
    parseCsvText(sample, "festival-sample-reviews.csv");
  };

  const handleDownloadTemplate = () => {
    triggerCsvDownload("cinemood-template.csv", generateSampleBulkCsv());
  };

  const handleAnalyzeAll = async () => {
    if (items.length === 0 || analyzing) return;
    setAnalyzing(true);
    setSavedBatch(false);
    setError(null);

    const updated = [...items];
    for (let i = 0; i < updated.length; i++) {
      updated[i] = { ...updated[i], status: "processing" };
      setItems([...updated]);

      try {
        const res = await analyzeReview({
          movieTitle: updated[i].movieTitle,
          reviewText: updated[i].reviewText,
        });
        updated[i] = { ...updated[i], status: "done", result: res };
      } catch (err) {
        updated[i] = {
          ...updated[i],
          status: "error",
          error: err instanceof Error ? err.message : "Analysis failed",
        };
      }
      setItems([...updated]);
    }
    setAnalyzing(false);
  };

  const handleSaveBatch = () => {
    const completed = items.filter((item) => item.status === "done" && item.result);
    if (completed.length === 0) return;
    addBulkReviews(
      completed.map((c) => ({
        movieTitle: c.movieTitle,
        reviewText: c.reviewText,
        result: c.result!,
      })),
      generateId("batch")
    );
    setSavedBatch(true);
  };

  const handleClear = () => {
    setItems([]);
    setFileName(null);
    setUploadProgress(0);
    setError(null);
    setSavedBatch(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "movie" ? "asc" : "desc");
    }
  };

  const summary = useMemo(() => {
    const completed = items.filter((i) => i.status === "done" && i.result);
    const positive = completed.filter((i) => i.result?.sentiment === "positive").length;
    const negative = completed.length - positive;
    const avgConfidence =
      completed.length > 0
        ? completed.reduce((acc, i) => acc + (i.result?.confidence ?? 0), 0) /
          completed.length
        : 0;
    const progress =
      items.length > 0 ? Math.round((completed.length / items.length) * 100) : 0;
    return {
      total: items.length,
      completed: completed.length,
      positive,
      negative,
      avgConfidence,
      progress,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items
      .filter((item) => {
        if (filterSentiment !== "all") {
          if (item.result?.sentiment !== filterSentiment) return false;
        }
        if (q) {
          return (
            item.movieTitle.toLowerCase().includes(q) ||
            item.reviewText.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const mult = sortDir === "asc" ? 1 : -1;
        if (sortKey === "movie") {
          return a.movieTitle.localeCompare(b.movieTitle) * mult;
        }
        if (sortKey === "sentiment") {
          const sa = a.result?.sentiment ?? "zzz";
          const sb = b.result?.sentiment ?? "zzz";
          return sa.localeCompare(sb) * mult;
        }
        const ca = a.result?.confidence ?? -1;
        const cb = b.result?.confidence ?? -1;
        return (ca - cb) * mult;
      });
  }, [items, searchQuery, filterSentiment, sortKey, sortDir]);

  return (
    <div className="mx-auto max-w-[1380px] space-y-10 px-4 py-10 sm:px-6 sm:py-12 lg:px-10">
      <SectionHeading
        index="02"
        eyebrow="Document Processing Workspace"
        title="Bulk CSV Analysis"
        description="Ingest a structured CSV sheet of movie reviews, inspect parsed rows before execution, analyze every entry in sequence, and export scored results."
        action={
          <div className="flex flex-wrap gap-2">
            <ActionButton variant="outline" size="sm" onClick={handleDownloadTemplate}>
              <Download className="h-3.5 w-3.5" />
              <span>Template CSV</span>
            </ActionButton>
            <ActionButton variant="primary" size="sm" onClick={handleLoadSample}>
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Load Sample Batch</span>
            </ActionButton>
          </div>
        }
      />

      <DemoNotice
        label="Batch Simulation"
        message="Bulk scoring runs client-side with simulated predictions so you can test CSV parsing, progress indicators, filtering, and export before connecting the Python API."
      />

      {/* Document drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "relative flex flex-col items-center justify-between gap-6 border border-dashed p-8 transition-colors sm:flex-row sm:p-10",
          dragging
            ? "border-[#EAB54A] bg-[var(--cm-amber-tint)]"
            : "border-[var(--cm-border-strong)] bg-[var(--cm-surface-elevated)]"
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          aria-label="Upload CSV file of movie reviews"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />

        <div className="flex items-start gap-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-[var(--cm-border-strong)] bg-[var(--cm-surface)] text-[var(--cm-ink)]">
            <Upload className="h-5 w-5" strokeWidth={1.6} />
          </div>
          <div>
            <p className="font-editorial text-xl font-medium text-[var(--cm-ink)]">
              {fileName ? fileName : "Drop a CSV dossier here to begin"}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--cm-ink-secondary)]">
              Accepts UTF-8 <code>.csv</code> files with columns{" "}
              <code>movie_title</code> (optional) and <code>review_text</code>{" "}
              (or <code>review</code> / <code>text</code>).
            </p>
            {uploadProgress > 0 && (
              <div className="mt-3 flex items-center gap-3">
                <div className="h-1 w-48 bg-[var(--cm-border)]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${uploadProgress}%` }}
                    className="h-full bg-[#EAB54A]"
                  />
                </div>
                <span className="tabular-nums text-[11px] text-[var(--cm-muted)]">
                  Loaded {uploadProgress}% · {items.length} rows parsed
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2.5">
          <ActionButton
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={analyzing}
          >
            Choose CSV File
          </ActionButton>
          {items.length > 0 && (
            <ActionButton
              variant="ghost"
              onClick={handleClear}
              disabled={analyzing}
              aria-label="Clear uploaded batch"
            >
              <Trash2 className="h-4 w-4" />
            </ActionButton>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 border-l-2 border-[#CB5050] bg-[var(--cm-negative-tint)] px-4 py-3 text-xs text-[var(--cm-negative)]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={<FileSpreadsheet className="h-10 w-10" strokeWidth={1.3} />}
          title="No CSV Loaded Yet"
          description="Upload a movie review CSV or click Load Sample Batch above to preview the document-processing pipeline."
          action={
            <ActionButton variant="amber" onClick={handleLoadSample}>
              Load 6 Sample Reviews
            </ActionButton>
          }
        />
      ) : (
        <div className="space-y-8">
          {/* Action + progress strip */}
          <div className="flex flex-col justify-between gap-4 border-y border-[var(--cm-border)] py-5 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--cm-muted)] tabular-nums">
                <span>Batch Progress</span>
                <span className="text-[var(--cm-ink)]">
                  {summary.completed} / {summary.total} ({summary.progress}%)
                </span>
              </div>
              <div className="h-1.5 w-64 max-w-full bg-[var(--cm-surface-sunken)]">
                <motion.div
                  animate={{ width: `${summary.progress}%` }}
                  transition={{ duration: 0.3 }}
                  className="h-full bg-[#32886F]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <ActionButton
                variant="amber"
                onClick={handleAnalyzeAll}
                disabled={analyzing || summary.completed === summary.total}
              >
                <Play className="h-3.5 w-3.5" />
                <span>
                  {analyzing
                    ? `Analyzing ${summary.completed + 1} of ${summary.total}…`
                    : summary.completed === summary.total
                    ? "All Reviews Analyzed"
                    : "Analyze All Reviews"}
                </span>
              </ActionButton>

              <ActionButton
                variant="outline"
                onClick={handleSaveBatch}
                disabled={summary.completed === 0 || savedBatch}
              >
                {savedBatch ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--cm-positive)]" />
                    <span>Saved to History</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    <span>Save to History</span>
                  </>
                )}
              </ActionButton>

              <ActionButton
                variant="primary"
                onClick={() => exportBulkResultsToCsv(items)}
                disabled={summary.completed === 0}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </ActionButton>
            </div>
          </div>

          {/* Horizontal Sentiment Summary Strip */}
          <BulkSummaryStrip
            total={summary.total}
            positive={summary.positive}
            negative={summary.negative}
            completed={summary.completed}
            avgConfidence={summary.avgConfidence}
          />

          {/* Table controls */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative max-w-sm flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--cm-muted)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search film title or review text…"
                className="w-full border border-[var(--cm-border)] bg-[var(--cm-surface-elevated)] py-2 pr-3 pl-9 text-sm text-[var(--cm-ink)] placeholder:text-[var(--cm-muted)] focus:border-[#EAB54A] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 border border-[var(--cm-border)] p-0.5 text-[11px] uppercase tracking-[0.14em]">
              {(["all", "positive", "negative"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFilterSentiment(option)}
                  className={cn(
                    "cursor-pointer px-3 py-1.5 transition-colors",
                    filterSentiment === option
                      ? "bg-[var(--cm-ink)] text-[var(--cm-surface)]"
                      : "text-[var(--cm-ink-secondary)] hover:text-[var(--cm-ink)]"
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive results table */}
          <div className="overflow-x-auto border border-[var(--cm-border)]">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--cm-border)] bg-[var(--cm-surface-elevated)] text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--cm-muted)]">
                  <th className="w-12 px-4 py-3">#</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("movie")}
                      className="inline-flex cursor-pointer items-center gap-1.5 hover:text-[var(--cm-ink)]"
                    >
                      Movie Title
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Review Preview</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort("sentiment")}
                      className="inline-flex cursor-pointer items-center gap-1.5 hover:text-[var(--cm-ink)]"
                    >
                      Sentiment
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort("confidence")}
                      className="inline-flex cursor-pointer items-center gap-1.5 hover:text-[var(--cm-ink)]"
                    >
                      Confidence
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cm-border)]">
                {filteredItems.map((item, idx) => {
                  const expanded = expandedId === item.id;
                  return (
                    <React.Fragment key={item.id}>
                      <tr
                        onClick={() => setExpandedId(expanded ? null : item.id)}
                        className="cursor-pointer transition-colors hover:bg-[var(--cm-surface-elevated)]"
                      >
                        <td className="px-4 py-4 tabular-nums text-xs text-[var(--cm-muted)]">
                          {String(idx + 1).padStart(2, "0")}
                        </td>
                        <td className="px-4 py-4 font-editorial text-base font-medium text-[var(--cm-ink)]">
                          {item.movieTitle}
                        </td>
                        <td className="max-w-md px-4 py-4 text-xs leading-relaxed text-[var(--cm-ink-secondary)]">
                          {expanded
                            ? item.reviewText
                            : truncateText(item.reviewText, 110)}
                        </td>
                        <td className="px-4 py-4">
                          {item.status === "done" && item.result ? (
                            <SentimentMark sentiment={item.result.sentiment} />
                          ) : item.status === "processing" ? (
                            <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--cm-amber-ink)]">
                              Scoring…
                            </span>
                          ) : item.status === "error" ? (
                            <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--cm-negative)]">
                              Error
                            </span>
                          ) : (
                            <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--cm-muted)]">
                              Queued
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums text-xs font-medium text-[var(--cm-ink)]">
                          {item.result ? formatPercent(item.result.confidence) : "—"}
                        </td>
                      </tr>
                      {expanded && item.result && (
                        <tr className="bg-[var(--cm-surface-sunken)]">
                          <td colSpan={5} className="px-6 py-4">
                            <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="mr-1 text-[10px] uppercase tracking-[0.16em] text-[var(--cm-muted)]">
                                  Drivers:
                                </span>
                                {item.result.influentialWords.map((w) => (
                                  <span
                                    key={w.word}
                                    className={cn(
                                      "border px-2 py-0.5 text-[11px]",
                                      w.polarity === "positive"
                                        ? "border-[#32886F]/40 text-[var(--cm-positive)]"
                                        : "border-[#CB5050]/40 text-[var(--cm-negative)]"
                                    )}
                                  >
                                    {w.word} ({w.weight > 0 ? "+" : ""}
                                    {w.weight.toFixed(2)})
                                  </span>
                                ))}
                              </div>
                              <span className="tabular-nums text-[var(--cm-ink-secondary)]">
                                Pos {formatPercent(item.result.positiveProbability)} · Neg{" "}
                                {formatPercent(item.result.negativeProbability)}
                              </span>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
