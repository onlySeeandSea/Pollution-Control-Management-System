import type { AopAccomplishment, AopActivity, AopIndicator, WacsEntry, WasteGenerationLog } from "@/lib/types";
import { WACS_CATEGORIES, WACS_ROWS, type WacsRow } from "@/lib/reference/wacs-form";
import { sum } from "@/lib/utils";

/* ============================ AOP ============================ */

export function parseTarget(v: string): number | null {
  const t = v.trim();
  if (!t) return null;
  const n = Number(t.replace(/,/g, ""));
  return isFinite(n) ? n : null;
}

/** Leading number of a baseline text such as "15 (The PCOs …)". */
export function leadingNumber(v: string): number | null {
  const m = /^\s*(\d+(?:\.\d+)?)/.exec(v);
  return m ? Number(m[1]) : null;
}

export interface QuarterValue {
  quarter: 1 | 2 | 3 | 4;
  target: string;
  /** Numeric target for this quarter ("sustain" → previous numeric target). */
  targetNum: number | null;
  actual: number | null;
}

export interface IndicatorProgress {
  indicator: AopIndicator;
  totalTarget: number | null;
  actualToDate: number;
  /** 0–1, capped at 1 for display; null when the total target is not numeric. */
  ratio: number | null;
  quarters: QuarterValue[];
  /** Cumulative planned target for quarters that have ended as of `asOf`. */
  plannedToDate: number;
  behindSchedule: boolean;
  hasActuals: boolean;
}

/** End date of a quarter of the plan year. */
export function quarterEnd(year: number, q: 1 | 2 | 3 | 4): Date {
  return new Date(year, q * 3, 0, 23, 59, 59);
}

export function currentQuarter(year: number, asOf: Date): 0 | 1 | 2 | 3 | 4 {
  if (asOf.getFullYear() < year) return 0;
  if (asOf.getFullYear() > year) return 4;
  return (Math.floor(asOf.getMonth() / 3) + 1) as 1 | 2 | 3 | 4;
}

export function indicatorProgress(ind: AopIndicator, accs: AopAccomplishment[], planYear: number, asOf: Date = new Date()): IndicatorProgress {
  const mine = accs.filter((a) => a.indicatorId === ind.id);
  const raw = [ind.q1, ind.q2, ind.q3, ind.q4];
  let last: number | null = null;
  const quarters: QuarterValue[] = raw.map((t, i) => {
    const q = (i + 1) as 1 | 2 | 3 | 4;
    let targetNum = parseTarget(t);
    if (t.trim().toLowerCase() === "sustain") targetNum = last;
    if (targetNum !== null) last = targetNum;
    const qa = mine.filter((a) => a.quarter === q);
    return { quarter: q, target: t, targetNum: t.trim() ? targetNum : null, actual: qa.length ? sum(qa.map((a) => a.actualValue)) : null };
  });
  const totalTarget = parseTarget(ind.total);
  let actualToDate: number;
  let plannedToDate = 0;
  const ended = quarters.filter((q) => quarterEnd(planYear, q.quarter) < asOf);
  if (ind.aggregation === "sustain") {
    const withActual = quarters.filter((q) => q.actual !== null);
    actualToDate = withActual.length ? (withActual[withActual.length - 1].actual as number) : 0;
    const endedTargets = ended.map((q) => q.targetNum).filter((x): x is number => x !== null);
    plannedToDate = endedTargets.length ? endedTargets[endedTargets.length - 1] : 0;
  } else {
    actualToDate = sum(quarters.map((q) => q.actual));
    plannedToDate = sum(ended.map((q) => (q.target.trim() ? q.targetNum : 0)));
  }
  const ratio = totalTarget && totalTarget > 0 ? Math.min(actualToDate / totalTarget, 1) : null;
  return {
    indicator: ind,
    totalTarget,
    actualToDate,
    ratio,
    quarters,
    plannedToDate,
    behindSchedule: plannedToDate > 0 && actualToDate < plannedToDate,
    hasActuals: mine.length > 0,
  };
}

export interface ActivityProgress {
  activity: AopActivity;
  indicators: IndicatorProgress[];
  /** Mean of indicator ratios (0–1). */
  ratio: number;
  behindSchedule: boolean;
}

export function activityProgress(
  activity: AopActivity,
  indicators: AopIndicator[],
  accs: AopAccomplishment[],
  planYear: number,
  asOf: Date = new Date(),
): ActivityProgress {
  const inds = indicators.filter((i) => i.activityId === activity.id).sort((a, b) => a.seq - b.seq);
  const ip = inds.map((i) => indicatorProgress(i, accs, planYear, asOf));
  const ratios = ip.map((p) => p.ratio).filter((r): r is number => r !== null);
  const ratio = activity.status === "Completed" && !ratios.length ? 1 : ratios.length ? sum(ratios) / ratios.length : 0;
  return { activity, indicators: ip, ratio, behindSchedule: ip.some((p) => p.behindSchedule) };
}

export const AOP_STATUSES = ["Not Started", "Ongoing", "Completed", "Delayed"] as const;

export function aopStatusVariant(s: AopActivity["status"]): "success" | "brand" | "warning" | "neutral" {
  // Same mapping as the dashboard chart: gray / PSU blue / green / PSU yellow.
  return s === "Completed" ? "success" : s === "Ongoing" ? "brand" : s === "Delayed" ? "warning" : "neutral";
}

/* ============================ WACS ============================ */

export interface WacsComputedRow {
  row: WacsRow;
  days: (number | null)[];
  total: number;
  specify: string;
  /** Share of grand total (0–1) for item rows and totals. */
  share: number | null;
}

/** Compute every row of the WACS sheet: items from entries, totals by structure. */
export function computeWacs(entries: Pick<WacsEntry, "itemCode" | "days" | "specify">[]): WacsComputedRow[] {
  const byCode = new Map(entries.map((e) => [e.itemCode, e]));
  const itemDays = (code: string) => {
    const e = byCode.get(code);
    return Array.from({ length: 5 }, (_, i) => (e && typeof e.days[i] === "number" ? (e.days[i] as number) : null));
  };
  const sumDays = (rows: WacsRow[]) =>
    Array.from({ length: 5 }, (_, i) => {
      const vals = rows.map((r) => itemDays(r.code)[i]);
      return vals.some((v) => v !== null) ? sum(vals) : null;
    });

  const items = WACS_ROWS.filter((r) => r.kind === "item");
  const out: WacsComputedRow[] = WACS_ROWS.map((row) => {
    let days: (number | null)[];
    switch (row.kind) {
      case "item":
        days = itemDays(row.code);
        break;
      case "groupTotal":
        days = sumDays(items.filter((i) => i.group === row.group && i.category === row.category));
        break;
      case "subtotal":
        days = sumDays(items.filter((i) => i.category === row.category));
        break;
      case "grandTotal":
        days = sumDays(items);
        break;
      default:
        days = [null, null, null, null, null];
    }
    return { row, days, total: sum(days), specify: byCode.get(row.code)?.specify ?? "", share: null };
  });
  const grand = out.find((r) => r.row.kind === "grandTotal")?.total ?? 0;
  for (const r of out) if (r.row.kind !== "group") r.share = grand > 0 ? r.total / grand : null;
  return out;
}

export function wacsCategoryTotals(computed: WacsComputedRow[]) {
  return WACS_CATEGORIES.map((c) => {
    const sub = computed.find((r) => r.row.kind === "subtotal" && r.row.category === c.code);
    return { code: c.code, label: c.label, color: c.color, total: sub?.total ?? 0, share: sub?.share ?? null };
  });
}

export function wacsDaysRecorded(entries: Pick<WacsEntry, "days">[]): number {
  let n = 0;
  for (let i = 0; i < 5; i++) if (entries.some((e) => typeof e.days[i] === "number")) n++;
  return n;
}

/* ===================== Monthly waste classification ===================== */

export function monthlyTotals(logs: WasteGenerationLog[]): number[] {
  const out = Array.from({ length: 12 }, () => 0);
  for (const l of logs) if (l.amountKg !== null && l.month >= 1 && l.month <= 12) out[l.month - 1] += l.amountKg;
  return out;
}

export function totalsBy<K extends keyof WasteGenerationLog>(logs: WasteGenerationLog[], key: K): Map<string, number> {
  const m = new Map<string, number>();
  for (const l of logs) {
    if (l.amountKg === null) continue;
    const k = String(l[key]);
    m.set(k, (m.get(k) ?? 0) + l.amountKg);
  }
  return m;
}
