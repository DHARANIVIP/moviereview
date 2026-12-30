"use client";

import React from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SentimentLabel } from "@/types/sentiment";

interface SectionHeadingProps {
  index?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function SectionHeading({
  index,
  eyebrow,
  title,
  description,
  action,
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-b border-[var(--cm-border)] pb-4 sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className="space-y-1.5">
        {(index || eyebrow) && (
          <div className="flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--cm-muted)]">
            {index && (
              <span className="tabular-nums text-[var(--cm-amber-ink)]">
                {index}
              </span>
            )}
            {index && eyebrow && (
              <span className="h-[1px] w-5 bg-[var(--cm-border-strong)]" />
            )}
            {eyebrow && <span>{eyebrow}</span>}
          </div>
        )}
        <h2 className="font-editorial text-2xl font-medium tracking-[-0.015em] text-[var(--cm-ink)] sm:text-[28px] sm:leading-tight">
          {title}
        </h2>
        {description && (
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--cm-ink-secondary)]">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

interface SentimentMarkProps {
  sentiment: SentimentLabel;
  confidence?: number;
  className?: string;
  size?: "sm" | "md";
}

export function SentimentMark({
  sentiment,
  confidence,
  className,
  size = "sm",
}: SentimentMarkProps) {
  const isPositive = sentiment === "positive";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-medium uppercase tracking-[0.14em]",
        size === "sm" ? "text-[11px]" : "text-xs",
        isPositive ? "text-[var(--cm-positive)]" : "text-[var(--cm-negative)]",
        className
      )}
    >
      <span
        className={cn(
          "inline-block shrink-0 rounded-full",
          size === "sm" ? "h-1.5 w-1.5" : "h-2 w-2",
          isPositive ? "bg-[var(--cm-positive)]" : "bg-[var(--cm-negative)]"
        )}
      />
      <span>{isPositive ? "Positive" : "Negative"}</span>
      {confidence !== undefined && (
        <span className="tabular-nums text-[var(--cm-ink-secondary)]">
          · {confidence.toFixed(1)}%
        </span>
      )}
    </span>
  );
}

interface DemoNoticeProps {
  label?: string;
  message: string;
  className?: string;
}

export function DemoNotice({
  label = "Demonstration Mode",
  message,
  className,
}: DemoNoticeProps) {
  return (
    <div
      role="note"
      className={cn(
        "flex items-start gap-3 border-l-2 border-[#EAB54A] bg-[var(--cm-amber-tint)] px-4 py-3 text-xs leading-relaxed text-[var(--cm-ink)]",
        className
      )}
    >
      <Info
        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--cm-amber-ink)]"
        strokeWidth={1.75}
      />
      <p>
        <span className="mr-1.5 font-semibold uppercase tracking-[0.12em] text-[var(--cm-amber-ink)]">
          {label}:
        </span>
        <span className="text-[var(--cm-ink-secondary)]">{message}</span>
      </p>
    </div>
  );
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "amber" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export function ActionButton({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ButtonProps) {
  const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
    primary:
      "bg-[var(--cm-ink)] text-[var(--cm-surface)] hover:opacity-90 border border-[var(--cm-ink)]",
    amber:
      "bg-[#EAB54A] text-[#151719] hover:bg-[#dfb046] border border-[#EAB54A] font-medium",
    outline:
      "bg-transparent text-[var(--cm-ink)] border border-[var(--cm-border-strong)] hover:border-[var(--cm-ink)]",
    ghost:
      "bg-transparent text-[var(--cm-ink-secondary)] border border-transparent hover:text-[var(--cm-ink)] hover:bg-[var(--cm-surface-sunken)]",
    danger:
      "bg-transparent text-[var(--cm-negative)] border border-[var(--cm-negative)]/40 hover:bg-[var(--cm-negative-tint)]",
  };

  const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
    sm: "px-3 py-1.5 text-xs gap-1.5",
    md: "px-4 py-2.5 text-[13px] gap-2",
    lg: "px-6 py-3 text-sm gap-2.5",
  };

  return (
    <button
      {...props}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center rounded-[2px] tracking-[0.02em] transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-45",
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </button>
  );
}

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center border border-dashed border-[var(--cm-border-strong)] px-6 py-16 text-center">
      {icon && (
        <div className="mb-4 text-[var(--cm-muted)]">{icon}</div>
      )}
      <h3 className="font-editorial text-xl font-medium text-[var(--cm-ink)]">
        {title}
      </h3>
      <p className="mt-2 max-w-md text-sm text-[var(--cm-ink-secondary)]">
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
