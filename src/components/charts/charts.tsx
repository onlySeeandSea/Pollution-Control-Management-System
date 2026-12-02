"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn, formatNumber } from "@/lib/utils";

/* Chart conventions: bars ≤24px with 4px rounded data-ends, 2px surface gaps between
   stacked segments, 1px solid recessive gridlines, legend for ≥2 series, text in text
   colours (never the series colour), per-mark hover tooltip, and a data-table view. */

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => setWidth(entries[0].contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, width };
}

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * p;
}

function tick(v: number): string {
  if (Math.abs(v) >= 10000) return `${formatNumber(v / 1000, 1)}K`;
  return formatNumber(v, v < 10 ? 1 : 0);
}

export interface Series {
  name: string;
  color: string;
  values: number[];
}

interface Hover {
  x: number;
  y: number;
  title: string;
  lines: { color?: string; label: string; value: string }[];
}

function Tooltip({ hover }: { hover: Hover | null }) {
  if (!hover) return null;
  return (
    <div
      className="pointer-events-none absolute z-10 min-w-36 -translate-x-1/2 -translate-y-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-pop"
      style={{ left: hover.x, top: hover.y - 8 }}
    >
      <p className="mb-1 font-semibold text-ink">{hover.title}</p>
      {hover.lines.map((l) => (
        <div key={l.label} className="flex items-center justify-between gap-4 text-slate-600">
          <span className="flex items-center gap-1.5">
            {l.color ? <span className="size-2.5 rounded-sm" style={{ background: l.color }} /> : null}
            {l.label}
          </span>
          <span className="font-medium text-ink tabular">{l.value}</span>
        </div>
      ))}
    </div>
  );
}

export function Legend({ items, className }: { items: { name: string; color: string; value?: string }[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600", className)}>
      {items.map((i) => (
        <li key={i.name} className="flex items-center gap-1.5">
          <span className="size-2.5 shrink-0 rounded-sm" style={{ background: i.color }} aria-hidden />
          <span>{i.name}</span>
          {i.value ? <span className="font-medium text-ink tabular">{i.value}</span> : null}
        </li>
      ))}
    </ul>
  );
}

/** Vertical columns; stacked when more than one series. */
export function ColumnChart({
  categories,
  series,
  height = 220,
  unit = "",
  ariaLabel,
}: {
  categories: string[];
  series: Series[];
  height?: number;
  unit?: string;
  ariaLabel: string;
}) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<Hover | null>(null);
  const padL = 44;
  const padB = 26;
  const padT = 8;
  const totals = categories.map((_, i) => series.reduce((a, s) => a + (s.values[i] || 0), 0));
  const max = niceMax(Math.max(0, ...totals));
  const plotW = Math.max(0, width - padL - 4);
  const plotH = height - padB - padT;
  const band = categories.length ? plotW / categories.length : 0;
  const barW = Math.max(4, Math.min(24, band * 0.6));
  const y = (v: number) => padT + plotH - (v / max) * plotH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const labelEvery = band < 34 ? Math.ceil(34 / Math.max(band, 1)) : 1;
  const fmt = (v: number) => `${formatNumber(v)}${unit ? ` ${unit}` : ""}`;

  return (
    <div ref={ref} className="relative w-full" onMouseLeave={() => setHover(null)}>
      {width > 0 ? (
        <svg width={width} height={height} role="img" aria-label={ariaLabel} className="block">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={width - 4} y1={y(t)} y2={y(t)} stroke="#e5e7eb" strokeWidth={1} />
              <text x={padL - 8} y={y(t) + 4} textAnchor="end" className="fill-slate-500 text-[10px] tabular">
                {tick(t)}
              </text>
            </g>
          ))}
          {categories.map((c, i) => {
            const cx = padL + band * i + band / 2;
            let acc = 0;
            const segs = series
              .map((s) => ({ s, v: s.values[i] || 0 }))
              .filter((x) => x.v > 0)
              .map((x, k, arr) => {
                const y0 = y(acc);
                acc += x.v;
                const y1 = y(acc);
                const top = k === arr.length - 1;
                const h = Math.max(0, y0 - y1 - (k > 0 ? 2 : 0));
                return { ...x, y: y1, h, top };
              });
            return (
              <g key={c}>
                <rect
                  x={padL + band * i}
                  y={padT}
                  width={band}
                  height={plotH}
                  fill="transparent"
                  onMouseMove={() =>
                    setHover({
                      x: cx,
                      y: y(totals[i]),
                      title: c,
                      lines: [
                        ...series.map((s) => ({ color: series.length > 1 ? s.color : undefined, label: s.name, value: fmt(s.values[i] || 0) })),
                        ...(series.length > 1 ? [{ label: "Total", value: fmt(totals[i]) }] : []),
                      ],
                    })
                  }
                />
                {segs.map((sg) => (
                  <path key={sg.s.name} d={roundedTop(cx - barW / 2, sg.y, barW, sg.h, sg.top ? Math.min(4, sg.h) : 0)} fill={sg.s.color} pointerEvents="none" />
                ))}
                {i % labelEvery === 0 ? (
                  <text x={cx} y={height - 8} textAnchor="middle" className="fill-slate-500 text-[10px]">
                    {c.length > 10 ? c.slice(0, 9) + "…" : c}
                  </text>
                ) : null}
              </g>
            );
          })}
          <line x1={padL} x2={width - 4} y1={y(0)} y2={y(0)} stroke="#cbd5e1" strokeWidth={1} />
        </svg>
      ) : (
        <div style={{ height }} />
      )}
      <Tooltip hover={hover} />
      {series.length > 1 ? <Legend className="mt-2" items={series.map((s) => ({ name: s.name, color: s.color }))} /> : null}
    </div>
  );
}

function roundedTop(x: number, y: number, w: number, h: number, r: number): string {
  if (h <= 0) return "";
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h} L${x},${y + rr} Q${x},${y} ${x + rr},${y} L${x + w - rr},${y} Q${x + w},${y} ${x + w},${y + rr} L${x + w},${y + h} Z`;
}

/** Horizontal bars with labels on the left and the value at the bar tip. */
export function BarList({
  items,
  unit = "",
  valueFormat,
  max,
}: {
  items: { label: string; value: number; color?: string; hint?: string }[];
  unit?: string;
  valueFormat?: (v: number) => string;
  max?: number;
}) {
  const m = max ?? Math.max(0, ...items.map((i) => i.value));
  const fmt = valueFormat ?? ((v: number) => `${formatNumber(v)}${unit ? ` ${unit}` : ""}`);
  return (
    <ul className="space-y-2.5">
      {items.map((it) => (
        <li key={it.label} title={`${it.label}: ${fmt(it.value)}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
            <span className="truncate text-slate-600">{it.label}</span>
            <span className="shrink-0 font-medium text-ink tabular">
              {fmt(it.value)}
              {it.hint ? <span className="ml-1 font-normal text-slate-500">{it.hint}</span> : null}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-r bg-slate-100">
            <div className="h-full rounded-r" style={{ width: `${m > 0 ? Math.max(it.value > 0 ? 1.5 : 0, (it.value / m) * 100) : 0}%`, background: it.color ?? "var(--color-brand-600)" }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Donut for part-to-whole with ≤6 parts; legend carries names and values. */
export function DonutChart({
  items,
  centerLabel,
  centerValue,
  size = 168,
  valueFormat,
}: {
  items: { name: string; value: number; color: string }[];
  centerLabel: string;
  centerValue: string;
  size?: number;
  valueFormat?: (v: number) => string;
}) {
  const [active, setActive] = useState<string | null>(null);
  const total = items.reduce((a, b) => a + b.value, 0);
  const r = size / 2 - 6;
  const inner = r * 0.62;
  const c = size / 2;
  const fmt = valueFormat ?? ((v: number) => formatNumber(v));
  let angle = -Math.PI / 2;
  const arcs = total
    ? items
        .filter((i) => i.value > 0)
        .map((i) => {
          const a0 = angle;
          const a1 = angle + (i.value / total) * Math.PI * 2;
          angle = a1;
          return { ...i, d: arcPath(c, c, r, inner, a0, a1) };
        })
    : [];
  const act = items.find((i) => i.name === active);
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <svg width={size} height={size} role="img" aria-label={`${centerLabel}: ${centerValue}`} className="shrink-0">
        {total === 0 ? <circle cx={c} cy={c} r={(r + inner) / 2} fill="none" stroke="#e5e7eb" strokeWidth={r - inner} /> : null}
        {arcs.map((a) => (
          <path
            key={a.name}
            d={a.d}
            fill={a.color}
            stroke="#fff"
            strokeWidth={2}
            opacity={active && active !== a.name ? 0.35 : 1}
            onMouseEnter={() => setActive(a.name)}
            onMouseLeave={() => setActive(null)}
          >
            <title>{`${a.name}: ${fmt(a.value)} (${((a.value / total) * 100).toFixed(1)}%)`}</title>
          </path>
        ))}
        <text x={c} y={c - 2} textAnchor="middle" className="fill-ink text-lg font-semibold tabular">
          {act ? fmt(act.value) : centerValue}
        </text>
        <text x={c} y={c + 15} textAnchor="middle" className="fill-slate-500 text-[10px]">
          {act ? `${((act.value / (total || 1)) * 100).toFixed(1)}%` : centerLabel}
        </text>
      </svg>
      <ul className="min-w-[210px] flex-1 space-y-1.5 text-xs">
        {items.map((i) => (
          <li
            key={i.name}
            className={cn("flex items-center justify-between gap-3 rounded px-1 py-0.5", active === i.name && "bg-slate-50")}
            onMouseEnter={() => setActive(i.name)}
            onMouseLeave={() => setActive(null)}
          >
            <span className="flex min-w-0 items-center gap-2 text-slate-600">
              <span className="size-2.5 shrink-0 rounded-sm" style={{ background: i.color }} aria-hidden />
              <span className="truncate">{i.name}</span>
            </span>
            <span className="shrink-0 text-ink tabular">
              {fmt(i.value)}
              <span className="ml-1.5 text-slate-500">{total ? `${((i.value / total) * 100).toFixed(1)}%` : "—"}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function arcPath(cx: number, cy: number, r: number, ri: number, a0: number, a1: number): string {
  if (a1 - a0 >= Math.PI * 2 - 1e-6) a1 = a0 + Math.PI * 2 - 1e-4;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const p = (rad: number, a: number) => `${cx + rad * Math.cos(a)},${cy + rad * Math.sin(a)}`;
  return `M${p(r, a0)} A${r},${r} 0 ${large} 1 ${p(r, a1)} L${p(ri, a1)} A${ri},${ri} 0 ${large} 0 ${p(ri, a0)} Z`;
}

/** Card wrapper with a "show data" table toggle (accessible alternative to the chart). */
export function ChartCard({
  title,
  description,
  children,
  table,
  action,
  className,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  table?: { columns: string[]; rows: (string | number)[][] };
  action?: ReactNode;
  className?: string;
}) {
  const [showTable, setShowTable] = useState(false);
  return (
    <section className={cn("rounded-xl border border-slate-200 bg-white shadow-card", className)}>
      <header className="flex flex-wrap items-start justify-between gap-2 px-5 pt-4">
        <div>
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          {description ? <p className="mt-0.5 text-xs text-slate-500">{description}</p> : null}
        </div>
        <div className="flex items-center gap-2">
          {action}
          {table ? (
            <button type="button" onClick={() => setShowTable((v) => !v)} className="text-xs font-medium text-brand-700 hover:underline cursor-pointer">
              {showTable ? "Show chart" : "Show data"}
            </button>
          ) : null}
        </div>
      </header>
      <div className="px-5 pb-5 pt-3">
        {showTable && table ? (
          <div className="max-h-72 overflow-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-slate-500">
                  {table.columns.map((c) => (
                    <th key={c} className="border-b border-slate-200 py-1.5 pr-3 font-semibold">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((r, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    {r.map((v, j) => (
                      <td key={j} className={cn("py-1.5 pr-3", typeof v === "number" && "tabular text-right")}>
                        {typeof v === "number" ? formatNumber(v) : v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}
