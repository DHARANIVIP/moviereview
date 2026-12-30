"use client";

import React, { useState } from "react";
import { Check, Download, Moon, RotateCcw, Sun, Trash2 } from "lucide-react";
import {
  ActionButton,
  DemoNotice,
  SectionHeading,
} from "@/components/ui/EditorialPrimitives";
import { useReviews } from "@/context/ReviewContext";
import { useTheme } from "@/context/ThemeContext";
import { exportHistoryToCsv } from "@/lib/csvExport";
import { cn } from "@/lib/utils";
import { apiConfig } from "@/services/api";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const {
    reviews,
    preferences,
    updatePreferences,
    clearAllReviews,
    resetDemoData,
  } = useReviews();
  const [notice, setNotice] = useState<string | null>(null);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
  };

  return (
    <div className="mx-auto max-w-[1000px] space-y-10 px-4 py-10 sm:px-6 sm:py-12 lg:px-10">
      <SectionHeading
        index="05"
        eyebrow="Desk Preferences"
        title="Profile &amp; Settings"
        description="Manage editorial appearance, browser-local history behavior, and inspect the future Python ML API connection configuration."
      />

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 border-l-2 border-[#32886F] bg-[var(--cm-positive-tint)] px-4 py-3 text-xs text-[var(--cm-positive)]"
        >
          <Check className="h-3.5 w-3.5" />
          <span>{notice}</span>
        </div>
      )}

      {/* Appearance */}
      <section className="space-y-4 border-b border-[var(--cm-border)] pb-8">
        <div>
          <h2 className="font-editorial text-xl font-medium text-[var(--cm-ink)]">
            Appearance
          </h2>
          <p className="mt-1 text-xs text-[var(--cm-ink-secondary)]">
            Choose between the Warm Ivory daylight edition and Dark Charcoal
            screening room mode.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            {
              mode: "light" as const,
              title: "Warm Ivory (Light)",
              desc: "Editorial paper canvas #F5F3EE with charcoal ink.",
              icon: Sun,
            },
            {
              mode: "dark" as const,
              title: "Dark Charcoal (Dark)",
              desc: "Screening room canvas #151719 with ivory typography.",
              icon: Moon,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = theme === item.mode;
            return (
              <button
                key={item.mode}
                type="button"
                onClick={() => setTheme(item.mode)}
                className={cn(
                  "flex cursor-pointer items-start gap-4 border p-4 text-left transition-colors",
                  active
                    ? "border-[#EAB54A] bg-[var(--cm-amber-tint)]"
                    : "border-[var(--cm-border)] bg-[var(--cm-surface-elevated)] hover:border-[var(--cm-ink)]"
                )}
              >
                <Icon className="mt-0.5 h-5 w-5 text-[var(--cm-ink)]" strokeWidth={1.5} />
                <div>
                  <p className="text-sm font-medium text-[var(--cm-ink)]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--cm-ink-secondary)]">
                    {item.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Workspace preferences */}
      <section className="space-y-4 border-b border-[var(--cm-border)] pb-8">
        <div>
          <h2 className="font-editorial text-xl font-medium text-[var(--cm-ink)]">
            Analysis &amp; History Defaults
          </h2>
          <p className="mt-1 text-xs text-[var(--cm-ink-secondary)]">
            Stored locally in your browser via Local Storage.
          </p>
        </div>

        <div className="divide-y divide-[var(--cm-border)] border border-[var(--cm-border)] bg-[var(--cm-surface-elevated)]">
          <div className="flex items-center justify-between gap-4 p-4">
            <div>
              <p className="text-sm font-medium text-[var(--cm-ink)]">
                Auto-save analyzed reviews to history
              </p>
              <p className="text-xs text-[var(--cm-ink-secondary)]">
                Append every single-review prediction automatically into the
                Review History timeline.
              </p>
            </div>
            <input
              type="checkbox"
              checked={preferences.autoSaveToHistory}
              onChange={(e) => {
                updatePreferences({ autoSaveToHistory: e.target.checked });
                flash("Preferences updated.");
              }}
              aria-label="Auto-save analyzed reviews to history"
              className="h-4 w-4 cursor-pointer accent-[#EAB54A]"
            />
          </div>

          <div className="flex items-center justify-between gap-4 p-4">
            <div>
              <p className="text-sm font-medium text-[var(--cm-ink)]">
                Default Review History layout
              </p>
              <p className="text-xs text-[var(--cm-ink-secondary)]">
                Choose whether the archive opens as a 35mm film-strip timeline or
                a table.
              </p>
            </div>
            <select
              value={preferences.defaultHistoryView}
              aria-label="Default history view"
              onChange={(e) => {
                updatePreferences({
                  defaultHistoryView: e.target.value as "timeline" | "table",
                });
                flash("Default history view saved.");
              }}
              className="border border-[var(--cm-border)] bg-[var(--cm-surface)] px-3 py-1.5 text-xs text-[var(--cm-ink)]"
            >
              <option value="timeline">Film-Strip Timeline</option>
              <option value="table">Table View</option>
            </select>
          </div>
        </div>
      </section>

      {/* API Integration Readiness */}
      <section className="space-y-4 border-b border-[var(--cm-border)] pb-8">
        <div>
          <h2 className="font-editorial text-xl font-medium text-[var(--cm-ink)]">
            Future Python ML Backend Integration
          </h2>
          <p className="mt-1 text-xs text-[var(--cm-ink-secondary)]">
            All requests are centralized inside{" "}
            <code>src/services/api.ts</code> and controlled via environment
            variables.
          </p>
        </div>

        <DemoNotice
          label={apiConfig.useMock ? "Mock Mode Active" : "Live API Configured"}
          message={
            apiConfig.useMock
              ? "Set NEXT_PUBLIC_API_BASE_URL and NEXT_PUBLIC_USE_MOCK_API=false in frontend/.env.local when your FastAPI or Flask service is ready."
              : `Requests are routed to ${apiConfig.baseUrl}`
          }
        />

        <div className="grid grid-cols-1 gap-px border border-[var(--cm-border)] bg-[var(--cm-border)] text-xs sm:grid-cols-3">
          <div className="bg-[var(--cm-surface-elevated)] p-4">
            <span className="block text-[10px] uppercase tracking-[0.16em] text-[var(--cm-muted)]">
              API Base URL
            </span>
            <span className="mt-1 block font-mono text-[var(--cm-ink)]">
              {apiConfig.baseUrl || "Not configured"}
            </span>
          </div>
          <div className="bg-[var(--cm-surface-elevated)] p-4">
            <span className="block text-[10px] uppercase tracking-[0.16em] text-[var(--cm-muted)]">
              Runtime Mode
            </span>
            <span className="mt-1 block font-mono text-[var(--cm-amber-ink)]">
              {apiConfig.useMock ? "MOCK_DEMO" : "REMOTE_API"}
            </span>
          </div>
          <div className="bg-[var(--cm-surface-elevated)] p-4">
            <span className="block text-[10px] uppercase tracking-[0.16em] text-[var(--cm-muted)]">
              Request Timeout
            </span>
            <span className="mt-1 block font-mono tabular-nums text-[var(--cm-ink)]">
              {apiConfig.timeoutMs} ms
            </span>
          </div>
        </div>
      </section>

      {/* Local Data Management */}
      <section className="space-y-4">
        <div>
          <h2 className="font-editorial text-xl font-medium text-[var(--cm-ink)]">
            Local Archive Storage
          </h2>
          <p className="mt-1 text-xs text-[var(--cm-ink-secondary)]">
            Currently holding <span className="tabular-nums font-medium">{reviews.length}</span>{" "}
            review entries in browser Local Storage.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <ActionButton
            variant="outline"
            onClick={() => exportHistoryToCsv(reviews)}
            disabled={reviews.length === 0}
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Archive CSV</span>
          </ActionButton>
          <ActionButton
            variant="outline"
            onClick={() => {
              resetDemoData();
              flash("Curated demonstration reviews restored.");
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restore Demo Data</span>
          </ActionButton>
          <ActionButton
            variant="danger"
            onClick={() => {
              clearAllReviews();
              flash("Local review archive cleared.");
            }}
            disabled={reviews.length === 0}
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear Archive</span>
          </ActionButton>
        </div>
      </section>
    </div>
  );
}
