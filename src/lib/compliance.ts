import { DIVERTED_DISPOSITIONS, POLICY_CHECKLIST } from "@/lib/reference/waste-policy";
import { parseStandard, SMR_SCHEDULE } from "@/lib/reference/permits";
import type { EnvPermit, MonitoringResult, PolicyInspection, WasteDisposition } from "@/lib/types";
import { daysBetween, parseDate, sum, toDateInput } from "@/lib/utils";

export type PermitStatus = "Valid" | "Renewal due soon" | "Expired" | "No expiry stated";

/** Renewal must be filed on or before expiry (PTO cond. 3, WWDP cond. 10). "Due soon" = within 180 days (system-defined). */
export function permitStatus(p: Pick<EnvPermit, "expiryDate">, today = new Date()): { status: PermitStatus; days: number | null } {
  const exp = parseDate(p.expiryDate);
  if (!exp) return { status: "No expiry stated", days: null };
  const days = daysBetween(today, exp);
  return { status: days < 0 ? "Expired" : days <= 180 ? "Renewal due soon" : "Valid", days };
}

export function permitStatusVariant(s: PermitStatus): "success" | "warning" | "danger" | "neutral" {
  return s === "Valid" ? "success" : s === "Renewal due soon" ? "warning" : s === "Expired" ? "danger" : "neutral";
}

/** Quarterly SMR deadlines (15th of Apr/Jul/Oct/Jan) for a coverage year. */
export function smrDeadlines(year: number) {
  return SMR_SCHEDULE.map((q) => ({
    quarter: q.quarter,
    coverage: `${q.coverage} ${year}`,
    submission: q.submission,
    due: toDateInput(new Date(year + q.yearOffset, q.dueMonth - 1, q.dueDay)),
  }));
}

export function nextSmrDue(today = new Date()): { quarter: number; coverage: string; due: string } {
  const y = today.getFullYear();
  const all = [...smrDeadlines(y - 1), ...smrDeadlines(y)];
  const t = toDateInput(today);
  return all.find((d) => d.due >= t) ?? smrDeadlines(y + 1)[0];
}

export interface ParameterCheck {
  parameter: string;
  standard: string;
  limit: number | null;
  unit: string;
  value: number | null;
  exceeds: boolean;
}

export function evaluateResult(result: Pick<MonitoringResult, "values">, permit: Pick<EnvPermit, "effluentLimits"> | undefined): ParameterCheck[] {
  return (permit?.effluentLimits ?? []).map((l) => {
    const { value: limit, unit } = parseStandard(l.standard);
    const v = result.values.find((x) => x.parameter === l.parameter)?.value ?? null;
    return { parameter: l.parameter, standard: l.standard, limit, unit, value: v, exceeds: v !== null && limit !== null && v > limit };
  });
}

export function inspectionScore(i: Pick<PolicyInspection, "ratings">): { compliant: number; applicable: number; ratio: number | null; nonCompliant: string[] } {
  const rated = POLICY_CHECKLIST.filter((c) => i.ratings[c.key] && i.ratings[c.key] !== "N/A");
  const compliant = rated.filter((c) => i.ratings[c.key] === "Compliant").length;
  return {
    compliant,
    applicable: rated.length,
    ratio: rated.length ? compliant / rated.length : null,
    nonCompliant: rated.filter((c) => i.ratings[c.key] === "Non-compliant").map((c) => c.key),
  };
}

export function quarterOf(dateStr: string): { year: number; quarter: number } | null {
  const d = parseDate(dateStr);
  return d ? { year: d.getFullYear(), quarter: Math.floor(d.getMonth() / 3) + 1 } : null;
}

/** Share of recorded waste that was sold, composted or recycled (computed; not a policy target). */
export function diversionShare(rows: Pick<WasteDisposition, "disposition" | "quantityKg">[]): number | null {
  const total = sum(rows.map((r) => r.quantityKg));
  if (!total) return null;
  return sum(rows.filter((r) => DIVERTED_DISPOSITIONS.includes(r.disposition)).map((r) => r.quantityKg)) / total;
}
