"use client";

import { type ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: { value: T; label: ReactNode; count?: number }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("-mx-1 overflow-x-auto", className)}>
      <div role="tablist" className="inline-flex min-w-full gap-1 border-b-2 border-line px-1">
        {tabs.map((t) => {
          const active = t.value === value;
          return (
            <button
              key={t.value}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => onChange(t.value)}
              className={cn(
                "relative -mb-[2px] inline-flex items-center gap-2 whitespace-nowrap border-b-[3px] px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer",
                active ? "border-gold-400 text-brand-700" : "border-transparent text-muted hover:text-brand-700",
              )}
            >
              {t.label}
              {t.count !== undefined ? (
                <span className={cn("rounded-full px-1.5 text-xs", active ? "bg-brand-700 text-white" : "bg-mute-bg text-mute")}>{t.count}</span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Progress({ value, className, tone = "brand" }: { value: number; className?: string; tone?: "brand" | "success" | "warning" | "danger" | "gold" }) {
  const pct = Math.max(0, Math.min(100, value * 100));
  const color = { brand: "bg-brand-700", success: "bg-ok", warning: "bg-gold-400", danger: "bg-bad", gold: "bg-gold-400" }[tone];
  return (
    <div className={cn("h-2.5 w-full overflow-hidden rounded-full bg-mute-bg", className)} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
      <div className={cn("h-full rounded-full transition-[width]", color)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function EmptyState({ title, description, action, icon }: { title: string; description?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-brand-50 text-brand-700">{icon ?? <Inbox className="size-5" />}</div>
      <p className="font-medium text-ink">{title}</p>
      {description ? <p className="mt-1 max-w-md text-sm text-muted">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Pagination({ page, pageCount, onPage, total, pageSize }: { page: number; pageCount: number; onPage: (p: number) => void; total: number; pageSize: number }) {
  if (total <= pageSize) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm text-slate-600">
      <span>
        {from}–{to} of {total}
      </span>
      <div className="flex items-center gap-1">
        <Button variant="outline" size="iconSm" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page">
          <ChevronLeft />
        </Button>
        <span className="px-2 tabular">
          {page} / {pageCount}
        </span>
        <Button variant="outline" size="iconSm" onClick={() => onPage(page + 1)} disabled={page >= pageCount} aria-label="Next page">
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

export function usePaged<T>(items: T[], page: number, pageSize: number) {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const p = Math.min(page, pageCount);
  return { rows: items.slice((p - 1) * pageSize, p * pageSize), pageCount, page: p };
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "brand",
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: "brand" | "success" | "warning" | "danger" | "gold" | "neutral";
  href?: string;
}) {
  const toneCls = {
    brand: "bg-brand-700 text-white",
    success: "bg-ok-bg text-ok",
    warning: "bg-gold-400 text-brand-700",
    danger: "bg-bad-bg text-bad",
    gold: "bg-gold-400 text-brand-700",
    neutral: "bg-info-bg text-brand-700",
  }[tone];
  const inner = (
    <div className={cn("flex h-full items-center gap-3.5 rounded-card border border-line border-t-[3px] bg-white p-4 shadow-card transition-colors", tone === "gold" || tone === "warning" ? "border-t-gold-400" : "border-t-brand-700", href && "hover:border-brand-600")}>
      {icon ? <div className={cn("flex size-11 shrink-0 items-center justify-center rounded-[10px] [&_svg]:size-5", toneCls)}>{icon}</div> : null}
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
        <p className="mt-0.5 text-[28px] leading-tight font-semibold text-ink tabular">{value}</p>
        {hint ? <p className="mt-0.5 text-xs text-muted">{hint}</p> : null}
      </div>
    </div>
  );
  return href ? (
    <Link href={href} className="block h-full rounded-xl focus-visible:outline-2">
      {inner}
    </Link>
  ) : (
    inner
  );
}

export function Spinner({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-muted" role="status">
      <span className="size-5 animate-spin rounded-full border-2 border-brand-100 border-t-gold-400" aria-hidden />
      {label}
    </div>
  );
}
