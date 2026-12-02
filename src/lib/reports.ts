import { diversionShare, evaluateResult, inspectionScore, permitStatus, quarterOf } from "@/lib/compliance";
import { DISPOSITION_TYPES, POLICY_CHECKLIST, POLICY_WASTE_CATEGORIES } from "@/lib/reference/waste-policy";
import { PM_BRANCHES, retentionFor } from "@/lib/reference/process-manual";
import { activityProgress, computeWacs, indicatorProgress, monthlyTotals, wacsCategoryTotals, wacsDaysRecorded } from "@/lib/analytics";
import type { DataSnapshot } from "@/lib/data/repository";
import type { ReportSpec, RowStyle } from "@/lib/export/report-spec";
import { ACCREDITATION_VALIDITY_YEARS, JD_DUTIES } from "@/lib/reference/pco-jd";
import { MONTHS, WACS_CATEGORIES, WC_CLASSIFICATIONS } from "@/lib/reference/wacs-form";
import type { AopActivity, AopPlan, AppSettings, ComplianceRecord, DocumentRecord, IncidentReport, WacsStudy } from "@/lib/types";
import { addYears, daysBetween, formatBytes, formatDate, formatDateTime, formatNumber, formatPercent, parseDate, sum } from "@/lib/utils";

const SAMPLE_NOTICE = "This report includes records marked SAMPLE (fictitious demonstration data). They are not actual PSU records.";

function generated() {
  return formatDateTime(new Date().toISOString());
}

function inRange(date: string, from: string, to: string): boolean {
  if (!from && !to) return true;
  const d = parseDate(date);
  if (!d) return false;
  const f = parseDate(from);
  const t = parseDate(to);
  if (f && d < f) return false;
  if (t && d > t) return false;
  return true;
}

export function periodLabel(from: string, to: string) {
  if (!from && !to) return "All dates";
  return `${from ? formatDate(from) : "…"} – ${to ? formatDate(to) : "…"}`;
}

/* ----------------------------- AOP ----------------------------- */

export function aopAccomplishmentReport(
  data: DataSnapshot,
  plan: AopPlan,
  settings: AppSettings,
  opts: { quarter: 0 | 1 | 2 | 3 | 4; activityId?: string; generatedBy?: string },
): ReportSpec {
  const acts = data.aop_activities.filter((a) => a.planId === plan.id && (!opts.activityId || a.id === opts.activityId)).sort((a, b) => a.seq - b.seq);
  const accs = data.aop_accomplishments.filter((x) => (opts.quarter ? x.quarter === opts.quarter : true));
  const rows: (string | number)[][] = [];
  const styles: RowStyle[] = [];
  for (const a of acts) {
    const inds = data.aop_indicators.filter((i) => i.activityId === a.id).sort((x, y) => x.seq - y.seq);
    inds.forEach((ind, k) => {
      const p = indicatorProgress(ind, data.aop_accomplishments, plan.year);
      const target = opts.quarter ? ([ind.q1, ind.q2, ind.q3, ind.q4][opts.quarter - 1] || "—") : ind.total || "—";
      const qAcc = accs.filter((x) => x.indicatorId === ind.id);
      const actual = opts.quarter ? (qAcc.length ? sum(qAcc.map((x) => x.actualValue)) : "—") : p.hasActuals ? p.actualToDate : "—";
      const narrative = qAcc
        .map((x) => `Q${x.quarter}${x.implementationDate ? ` (${formatDate(x.implementationDate)})` : ""}: ${x.accomplishment}${x.remarks ? ` — ${x.remarks}` : ""}`)
        .join("\n");
      rows.push([
        k === 0 ? `${a.seq}` : "",
        k === 0 ? a.objective : "",
        ind.label,
        ind.baseline,
        target,
        actual,
        opts.quarter ? "" : p.ratio === null ? "—" : formatPercent(p.ratio, 0),
        narrative || "—",
        k === 0 ? `${a.status}${a.responsibleUnits ? `\n${a.responsibleUnits}` : ""}` : "",
      ]);
      styles.push("normal");
    });
  }
  const sampleUsed = accs.some((x) => x.isSample && acts.some((a) => a.id === x.activityId));
  const progress = acts.map((a) => activityProgress(a, data.aop_indicators, data.aop_accomplishments, plan.year));
  const single = opts.activityId ? acts[0] : undefined;
  return {
    title: single ? `AOP Accomplishment Report — Activity ${single.seq}` : `${plan.title} — Accomplishment Report`,
    subtitle: `${plan.strategicGoal} · ${plan.keyResultArea}`,
    period: opts.quarter ? `${ordinal(opts.quarter)} Quarter ${plan.year}` : `Calendar year ${plan.year}`,
    office: plan.office,
    generatedAt: generated(),
    generatedBy: opts.generatedBy,
    orientation: "landscape",
    notice: sampleUsed ? SAMPLE_NOTICE : undefined,
    fileBase: single ? `aop-activity-${single.seq}-accomplishment` : `aop-${plan.year}-accomplishment${opts.quarter ? `-q${opts.quarter}` : ""}`,
    sections: [
      {
        kind: "stats",
        items: [
          { label: "Activities", value: String(acts.length) },
          { label: "Completed", value: String(acts.filter((a) => a.status === "Completed").length) },
          { label: "Ongoing", value: String(acts.filter((a) => a.status === "Ongoing").length) },
          { label: "Average progress vs total target", value: formatPercent(progress.length ? sum(progress.map((p) => p.ratio)) / progress.length : 0, 0) },
        ],
      },
      {
        kind: "table",
        heading: "Planned targets versus actual accomplishments",
        columns: [
          { label: "#", width: 0.4, align: "center" },
          { label: "Objective", width: 3 },
          { label: "Key Performance Indicator", width: 2.6 },
          { label: "Baseline 2027", width: 1.3 },
          { label: opts.quarter ? `Q${opts.quarter} target` : "Total target", width: 0.9, align: "center" },
          { label: "Actual", width: 0.8, align: "center" },
          { label: "% of total", width: 0.8, align: "center" },
          { label: "Accomplishment / evidence notes", width: 3.4 },
          { label: "Status / responsible", width: 1.6 },
        ],
        rows,
        rowStyles: styles,
      },
      {
        kind: "text",
        heading: "Notes",
        text: 'Targets, objectives and KPIs are as written in "AOP for WMPC 2028.docx". KPIs with "sustain" quarterly targets are measured by the latest reported value; all other KPIs are cumulative. Status values are a monitoring convention of this system.',
      },
    ],
    signatories: [
      { label: "Prepared by", name: settings.aopPreparedBy, title: settings.aopPreparedByTitle },
      { label: "Noted", name: settings.aopNotedBy, title: settings.aopNotedByTitle },
    ],
  };
}

export function aopImplementationReport(data: DataSnapshot, plan: AopPlan, settings: AppSettings, opts: { status: string; generatedBy?: string }): ReportSpec {
  const acts = data.aop_activities
    .filter((a) => a.planId === plan.id && (!opts.status || a.status === opts.status))
    .sort((a, b) => a.seq - b.seq);
  const rows = acts.map((a) => {
    const p = activityProgress(a, data.aop_indicators, data.aop_accomplishments, plan.year);
    const evid = data.documents.filter((d) => d.linkedType === "aop_activity" && d.linkedId === a.id).length;
    return [a.seq, a.ppa, a.responsibleUnits, a.level, a.status + (p.behindSchedule ? " (behind schedule)" : ""), formatPercent(p.ratio, 0), evid, a.responsiblePerson || "—", a.targetDate ? formatDate(a.targetDate) : "—"];
  });
  return {
    title: `${plan.title} — Implementation Status`,
    subtitle: plan.office,
    period: `Calendar year ${plan.year}${opts.status ? ` · Status: ${opts.status}` : ""}`,
    office: plan.office,
    generatedAt: generated(),
    generatedBy: opts.generatedBy,
    orientation: "landscape",
    fileBase: `aop-${plan.year}-implementation-status`,
    notice: data.aop_accomplishments.some((x) => x.isSample) ? SAMPLE_NOTICE : undefined,
    sections: [
      {
        kind: "stats",
        items: (["Not Started", "Ongoing", "Completed", "Delayed"] as const).map((s) => ({ label: s, value: String(data.aop_activities.filter((a) => a.planId === plan.id && a.status === s).length) })),
      },
      {
        kind: "table",
        heading: "Activities",
        columns: [
          { label: "#", width: 0.4, align: "center" },
          { label: "Programs / Projects / Activities", width: 3.5 },
          { label: "Responsible work units", width: 2 },
          { label: "Level", width: 1 },
          { label: "Status", width: 1.4 },
          { label: "Progress", width: 0.8, align: "center" },
          { label: "Evidence files", width: 0.8, align: "center" },
          { label: "Responsible person", width: 1.4 },
          { label: "Target date", width: 1 },
        ],
        rows,
      },
    ],
    signatories: [
      { label: "Prepared by", name: settings.aopPreparedBy, title: settings.aopPreparedByTitle },
      { label: "Noted", name: settings.aopNotedBy, title: settings.aopNotedByTitle },
    ],
  };
}

function ordinal(n: number) {
  return ["", "1st", "2nd", "3rd", "4th"][n] ?? String(n);
}

/* ----------------------------- WACS ----------------------------- */

export function wacsStudyReport(study: WacsStudy, data: DataSnapshot, settings: AppSettings, generatedBy?: string): ReportSpec {
  const entries = data.wacs_entries.filter((e) => e.studyId === study.id);
  const computed = computeWacs(entries);
  const grand = computed.find((c) => c.row.kind === "grandTotal")?.total ?? 0;
  const catLabel = (code: string) => WACS_CATEGORIES.find((c) => c.code === code)?.label ?? "";
  const rows: (string | number)[][] = [];
  const styles: RowStyle[] = [];
  let lastCat = "";
  for (const c of computed) {
    const cat = c.row.category === "ALL" ? "" : catLabel(c.row.category);
    const showCat = cat !== lastCat ? cat : "";
    lastCat = cat;
    const label = c.row.kind === "item" && c.row.group ? `   ${c.row.label}` : c.row.label;
    const lbl = c.row.specify && c.specify ? `${label}: ${c.specify}` : label;
    if (c.row.kind === "group") {
      rows.push([showCat, lbl, "", "", "", "", "", "", ""]);
      styles.push("group");
      continue;
    }
    rows.push([showCat, lbl, ...c.days.map((d) => (d === null ? "" : formatNumber(d))), formatNumber(c.total), c.share === null ? "" : formatPercent(c.share)]);
    styles.push(c.row.kind === "grandTotal" ? "total" : c.row.kind === "item" ? "normal" : "subtotal");
  }
  const cats = wacsCategoryTotals(computed);
  return {
    title: "Waste Analysis and Characterization Study (WACS)",
    subtitle: study.title,
    period: `${formatDate(study.startDate)} (5-day sampling)`,
    office: settings.officeName,
    generatedAt: generated(),
    generatedBy,
    orientation: "landscape",
    notice: study.isSample ? "SAMPLE study — fictitious weights for demonstration. Not an official WACS finding." : study.status === "Draft" ? "DRAFT — this study has not been submitted." : undefined,
    fileBase: `wacs-${study.campus.replace(/\W+/g, "-").toLowerCase()}-${study.startDate}`,
    sections: [
      {
        kind: "kv",
        heading: "Study details",
        pairs: [
          ["Campus", study.campus],
          ["Building / location", study.building],
          ["Sampling dates", study.dayDates.map((d, i) => (d ? `Day ${i + 1}: ${formatDate(d)}` : "")).filter(Boolean).join("; ") || formatDate(study.startDate)],
          ["Days with data", `${wacsDaysRecorded(entries)} of 5`],
          ["Conducted by", study.conductedBy],
          ["Status", study.status + (study.submittedAt ? ` (${formatDateTime(study.submittedAt)})` : "")],
          ["Remarks", study.remarks],
        ],
      },
      {
        kind: "stats",
        items: [{ label: "Total weight (5 days)", value: `${formatNumber(grand)} kg` }, ...cats.slice(0, 3).map((c) => ({ label: c.label, value: `${formatNumber(c.total)} kg (${formatPercent(c.share)})` }))],
      },
      {
        kind: "table",
        heading: "WACS form — weight (kg)",
        columns: [
          { label: "Waste Category", width: 2 },
          { label: "Sub-Category", width: 3.6 },
          { label: "Day 1", align: "right" },
          { label: "Day 2", align: "right" },
          { label: "Day 3", align: "right" },
          { label: "Day 4", align: "right" },
          { label: "DAY 5", align: "right" },
          { label: "Total", align: "right" },
          { label: "% of total", align: "right" },
        ],
        rows,
        rowStyles: styles,
      },
      {
        kind: "table",
        heading: "Composition by waste category",
        columns: [{ label: "Waste Category", width: 3 }, { label: "Total (kg)", align: "right" }, { label: "Share", align: "right" }],
        rows: cats.map((c) => [c.label, formatNumber(c.total), formatPercent(c.share)]),
      },
      { kind: "text", heading: "Notes", text: "Sub-totals, totals and percentages are computed by the system from the entered weights (the standardized form leaves them blank)." },
    ],
    signatories: [
      { label: "Prepared by", name: settings.reportPreparedBy, title: settings.reportPreparedByTitle },
      { label: "Approved by", name: settings.reportApprovedBy, title: settings.reportApprovedByTitle },
    ],
  };
}

export function wasteGenerationReport(data: DataSnapshot, settings: AppSettings, opts: { year: number; campus: string; generatedBy?: string }): ReportSpec {
  const logs = data.waste_generation_logs.filter((l) => l.year === opts.year && (!opts.campus || l.campus === opts.campus));
  const buildings = Array.from(new Set(logs.map((l) => l.building)));
  const order = [...settings.buildings.filter((b) => buildings.includes(b)), ...buildings.filter((b) => !settings.buildings.includes(b))];
  const rows: (string | number)[][] = [];
  const styles: RowStyle[] = [];
  for (const b of order) {
    WC_CLASSIFICATIONS.forEach((c, i) => {
      const vals = MONTHS.map((_, m) => {
        const hit = logs.filter((l) => l.building === b && l.classification === c.name && l.month === m + 1 && l.amountKg !== null);
        return hit.length ? sum(hit.map((h) => h.amountKg)) : null;
      });
      rows.push([i === 0 ? b : "", c.name, ...vals.map((v) => (v === null ? "" : formatNumber(v))), formatNumber(sum(vals))]);
      styles.push("normal");
    });
  }
  const mt = monthlyTotals(logs);
  rows.push(["TOTAL", "", ...mt.map((v) => formatNumber(v)), formatNumber(sum(mt))]);
  styles.push("total");
  const byClass = WC_CLASSIFICATIONS.map((c) => ({ c, v: sum(logs.filter((l) => l.classification === c.name).map((l) => l.amountKg)) }));
  const total = sum(byClass.map((x) => x.v));
  return {
    title: "Monthly Waste Generation by Classification",
    subtitle: opts.campus || "All campuses",
    period: String(opts.year),
    office: settings.officeName,
    generatedAt: generated(),
    generatedBy: opts.generatedBy,
    orientation: "landscape",
    notice: logs.some((l) => l.isSample) ? SAMPLE_NOTICE : logs.some((l) => l.source.startsWith("WACS -standardized")) ? "Includes values transcribed from the reference workbook; the workbook does not state their year (recorded as assumed)." : undefined,
    fileBase: `waste-generation-${opts.year}`,
    sections: [
      {
        kind: "stats",
        items: [{ label: "Total recorded", value: `${formatNumber(total)} kg` }, ...byClass.slice(0, 3).map((x) => ({ label: x.c.name, value: `${formatNumber(x.v)} kg` }))],
      },
      {
        kind: "table",
        heading: "Amount (kg) per building, waste classification and month",
        columns: [
          { label: "Office Building", width: 2 },
          { label: "Waste Classification", width: 1.8 },
          ...MONTHS.map((m) => ({ label: m.slice(0, 3), align: "right" as const, width: 0.8 })),
          { label: "Total", align: "right" as const, width: 1 },
        ],
        rows,
        rowStyles: styles,
        emptyText: "No waste generation records for this year and campus.",
      },
    ],
    signatories: [
      { label: "Prepared by", name: settings.reportPreparedBy, title: settings.reportPreparedByTitle },
      { label: "Approved by", name: settings.reportApprovedBy, title: settings.reportApprovedByTitle },
    ],
  };
}

export function wacsSummaryReport(data: DataSnapshot, settings: AppSettings, opts: { from: string; to: string; campus: string; status: string; generatedBy?: string }): ReportSpec {
  const studies = data.wacs_studies
    .filter((s) => (!opts.campus || s.campus === opts.campus) && (!opts.status || s.status === opts.status) && inRange(s.startDate, opts.from, opts.to))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const rows = studies.map((s) => {
    const entries = data.wacs_entries.filter((e) => e.studyId === s.id);
    const comp = computeWacs(entries);
    const cats = wacsCategoryTotals(comp);
    return [formatDate(s.startDate), s.title + (s.isSample ? " [SAMPLE]" : ""), s.campus, s.status, `${wacsDaysRecorded(entries)}/5`, ...cats.map((c) => formatNumber(c.total)), formatNumber(comp.at(-1)?.total ?? 0)];
  });
  return {
    title: "WACS Records Summary",
    subtitle: opts.campus || "All campuses",
    period: periodLabel(opts.from, opts.to),
    office: settings.officeName,
    generatedAt: generated(),
    generatedBy: opts.generatedBy,
    orientation: "landscape",
    notice: studies.some((s) => s.isSample) ? SAMPLE_NOTICE : undefined,
    fileBase: "wacs-summary",
    sections: [
      {
        kind: "table",
        heading: "Studies (kg per waste category over the 5 sampling days)",
        columns: [
          { label: "Start date", width: 1.1 },
          { label: "Study", width: 2.6 },
          { label: "Campus", width: 1.5 },
          { label: "Status", width: 0.9 },
          { label: "Days", width: 0.6, align: "center" },
          ...WACS_CATEGORIES.map((c) => ({ label: c.label, align: "right" as const, width: 1.1 })),
          { label: "Total", align: "right" as const, width: 0.9 },
        ],
        rows,
      },
    ],
  };
}

/* ----------------------------- PCO ----------------------------- */

export function complianceStatus(r: ComplianceRecord, today = new Date()): "Submitted" | "Overdue" | "Due soon" | "Open" {
  if (r.status === "Submitted") return "Submitted";
  const due = parseDate(r.dueDate);
  if (!due) return "Open";
  const d = daysBetween(today, due);
  if (d < 0) return "Overdue";
  if (d <= 14) return "Due soon";
  return "Open";
}

export function incidentTimeliness(i: IncidentReport): { hours: number | null; onTime: boolean | null } {
  if (!i.reportedToEmbAt || !i.occurredAt) return { hours: null, onTime: null };
  const h = (new Date(i.reportedToEmbAt).getTime() - new Date(i.occurredAt).getTime()) / 3_600_000;
  return { hours: h, onTime: h <= 24 };
}

export function accreditationInfo(accreditationDate: string, today = new Date()) {
  if (!accreditationDate) return { renewal: "", status: "Not accredited" as const, days: null as number | null };
  const renewal = addYears(accreditationDate, ACCREDITATION_VALIDITY_YEARS);
  const d = daysBetween(today, parseDate(renewal) as Date);
  return { renewal, days: d, status: d < 0 ? ("Renewal overdue" as const) : d <= 90 ? ("Renewal due soon" as const) : ("Valid" as const) };
}

export function pcoComplianceReport(data: DataSnapshot, settings: AppSettings, opts: { from: string; to: string; campus: string; generatedBy?: string }): ReportSpec {
  const officerName = (id: string) => data.pco_officers.find((o) => o.id === id)?.fullName ?? "—";
  const recs = data.compliance_records
    .filter((r) => (!opts.campus || r.campus === opts.campus) && inRange(r.dueDate || r.submittedDate, opts.from, opts.to))
    .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""));
  const incidents = data.incident_reports.filter((i) => (!opts.campus || i.campus === opts.campus) && inRange(i.occurredAt.slice(0, 10), opts.from, opts.to));
  const officers = data.pco_officers.filter((o) => !opts.campus || o.campus === opts.campus);
  const anySample = recs.some((r) => r.isSample) || incidents.some((i) => i.isSample) || officers.some((o) => o.isSample);
  return {
    title: "Pollution Control Officer — Compliance Report",
    subtitle: opts.campus || "All campuses",
    period: periodLabel(opts.from, opts.to),
    office: settings.officeName,
    generatedAt: generated(),
    generatedBy: opts.generatedBy,
    orientation: "landscape",
    notice: anySample ? SAMPLE_NOTICE : undefined,
    fileBase: "pco-compliance-report",
    sections: [
      {
        kind: "stats",
        items: [
          { label: "Compliance records", value: String(recs.length) },
          { label: "Submitted", value: String(recs.filter((r) => r.status === "Submitted").length) },
          { label: "Overdue", value: String(recs.filter((r) => complianceStatus(r) === "Overdue").length) },
          { label: "Incidents (24-hour reports)", value: String(incidents.length) },
        ],
      },
      {
        kind: "table",
        heading: "Pollution Control Officers and accreditation (renewal every 3 years per JD)",
        columns: [{ label: "Name", width: 2 }, { label: "Campus", width: 1.6 }, { label: "Category", width: 0.8 }, { label: "Basic PCO training", width: 1.2 }, { label: "Accreditation", width: 1.2 }, { label: "Renewal due", width: 1.2 }, { label: "Status", width: 1.2 }],
        rows: officers.map((o) => {
          const a = accreditationInfo(o.accreditationDate);
          return [o.fullName + (o.isSample ? " [SAMPLE]" : ""), o.campus, o.campusCategory || "—", o.basicTrainingDate ? formatDate(o.basicTrainingDate) : "Not recorded", o.accreditationNo || "—", a.renewal ? formatDate(a.renewal) : "—", a.status];
        }),
      },
      {
        kind: "table",
        heading: "Compliance submissions",
        columns: [
          { label: "Type", width: 2 },
          { label: "JD duty", width: 0.6, align: "center" },
          { label: "Title", width: 2.4 },
          { label: "Campus", width: 1.4 },
          { label: "Period", width: 1 },
          { label: "Due", width: 1 },
          { label: "Submitted", width: 1 },
          { label: "Status", width: 1 },
          { label: "PCO", width: 1.6 },
        ],
        rows: recs.map((r) => [r.recordType, r.dutyNo, r.title, r.campus, r.periodCovered, formatDate(r.dueDate), formatDate(r.submittedDate), complianceStatus(r), officerName(r.officerId)]),
      },
      {
        kind: "table",
        heading: "Incident / exceedance reports (JD duties 12–13: written report within 24 hours)",
        columns: [
          { label: "Date/time", width: 1.3 },
          { label: "Type", width: 2 },
          { label: "Campus", width: 1.2 },
          { label: "Cause(s)", width: 1.6 },
          { label: "Estimated amount released", width: 1.4 },
          { label: "Interim measures", width: 1.8 },
          { label: "Reported to EMB", width: 1.3 },
          { label: "Within 24 h", width: 0.8, align: "center" },
        ],
        rows: incidents.map((i) => {
          const t = incidentTimeliness(i);
          return [formatDateTime(i.occurredAt), i.incidentType, i.campus, i.causes, i.estimatedAmountReleased, i.interimMeasures, formatDateTime(i.reportedToEmbAt, "Not yet reported"), t.onTime === null ? "—" : t.onTime ? "Yes" : `No (${t.hours?.toFixed(1)} h)`];
        }),
      },
    ],
    signatories: [
      { label: "Prepared by", name: settings.reportPreparedBy, title: settings.reportPreparedByTitle },
      { label: "Approved by", name: settings.reportApprovedBy, title: settings.reportApprovedByTitle },
    ],
  };
}

export function dutyLabel(no: number) {
  const d = JD_DUTIES.find((x) => x.no === no);
  return d ? `${d.no}. ${d.short}` : String(no);
}

/* ----------------------------- Documents ----------------------------- */

export function documentRegisterReport(
  docs: DocumentRecord[],
  settings: AppSettings,
  linkedLabel: (d: DocumentRecord) => string,
  opts: { from: string; to: string; category: string; generatedBy?: string },
): ReportSpec {
  const list = docs
    .filter((d) => (!opts.category || d.category === opts.category) && inRange(d.createdAt.slice(0, 10), opts.from, opts.to))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const byCat = new Map<string, number>();
  for (const d of list) byCat.set(d.category, (byCat.get(d.category) ?? 0) + 1);
  return {
    title: "Document Register",
    subtitle: opts.category || "All categories",
    period: periodLabel(opts.from, opts.to),
    office: settings.officeName,
    generatedAt: generated(),
    generatedBy: opts.generatedBy,
    orientation: "landscape",
    notice: list.some((d) => d.isSample) ? SAMPLE_NOTICE : undefined,
    fileBase: "document-register",
    sections: [
      { kind: "stats", items: [{ label: "Documents", value: String(list.length) }, { label: "Categories", value: String(byCat.size) }, { label: "Total size", value: formatBytes(sum(list.map((d) => d.sizeBytes))) }] },
      {
        kind: "table",
        heading: "Documents by category",
        columns: [{ label: "Category", width: 3 }, { label: "Count", align: "right" }],
        rows: Array.from(byCat.entries()).sort((a, b) => b[1] - a[1]),
      },
      {
        kind: "table",
        heading: "Register",
        columns: [
          { label: "Uploaded", width: 1 },
          { label: "Title", width: 2.4 },
          { label: "Category", width: 1.8 },
          { label: "Linked to", width: 2.4 },
          { label: "File", width: 1.8 },
          { label: "Size", width: 0.7, align: "right" },
          { label: "Ver.", width: 0.4, align: "center" },
          { label: "Uploaded by", width: 1.4 },
          { label: "Keep until", width: 1.1 },
        ],
        rows: list.map((d) => {
          const ret = retentionFor(d.category);
          return [formatDate(d.createdAt.slice(0, 10)), d.title + (d.isSample ? " [SAMPLE]" : ""), d.category, linkedLabel(d) || "—", d.fileName, formatBytes(d.sizeBytes), d.version, d.uploadedBy, ret ? `${formatDate(addYears(d.createdAt.slice(0, 10), ret.retentionYears))} (${ret.disposal.toLowerCase()})` : "—"];
        }),
      },
    ],
  };
}

export type { AopActivity };

/* ----------------------------- Environmental compliance ----------------------------- */


export function wasteDispositionReport(data: DataSnapshot, settings: AppSettings, opts: { year: number; quarter: 0 | 1 | 2 | 3 | 4; campus: string; generatedBy?: string }): ReportSpec {
  const rows = data.waste_dispositions.filter((r) => {
    const q = quarterOf(r.dispositionDate);
    return q && q.year === opts.year && (!opts.quarter || q.quarter === opts.quarter) && (!opts.campus || r.campus === opts.campus);
  });
  const cats = POLICY_WASTE_CATEGORIES.map((c) => c.key);
  const matrix = DISPOSITION_TYPES.map((d) => {
    const vals = cats.map((c) => sum(rows.filter((r) => r.disposition === d && r.category === c).map((r) => r.quantityKg)));
    return [d, ...vals.map((v) => (v ? formatNumber(v) : "")), formatNumber(sum(vals))];
  });
  const catTotals = cats.map((c) => sum(rows.filter((r) => r.category === c).map((r) => r.quantityKg)));
  const total = sum(catTotals);
  const div = diversionShare(rows);
  return {
    title: "Waste Disposition Summary",
    subtitle: `${opts.campus || "All campuses"} — measured before LGU collection (Policy II.7)`,
    period: opts.quarter ? `Quarter ${opts.quarter}, ${opts.year}` : `Calendar year ${opts.year}`,
    office: settings.officeName,
    generatedAt: generated(),
    generatedBy: opts.generatedBy,
    orientation: "landscape",
    notice: rows.some((r) => r.isSample) ? SAMPLE_NOTICE : undefined,
    fileBase: `waste-disposition-${opts.year}${opts.quarter ? `-q${opts.quarter}` : ""}`,
    sections: [
      {
        kind: "stats",
        items: [
          { label: "Total recorded", value: `${formatNumber(total)} kg` },
          { label: "Entries", value: String(rows.length) },
          { label: "Sold, composted or recycled (computed)", value: formatPercent(div) },
          { label: "Special waste", value: `${formatNumber(catTotals[cats.indexOf("Special")])} kg` },
        ],
      },
      {
        kind: "table",
        heading: "Quantity (kg) by disposition and waste category",
        columns: [{ label: "Disposition", width: 2.6 }, ...POLICY_WASTE_CATEGORIES.map((c) => ({ label: c.label, align: "right" as const })), { label: "Total", align: "right" as const }],
        rows: [...matrix, ["TOTAL", ...catTotals.map((v) => formatNumber(v)), formatNumber(total)]],
        rowStyles: [...matrix.map(() => "normal" as const), "total" as const],
      },
      {
        kind: "table",
        heading: "Entries",
        columns: [{ label: "Date", width: 1 }, { label: "Campus", width: 1.6 }, { label: "Category", width: 1.1 }, { label: "Disposition", width: 2 }, { label: "kg", align: "right" }, { label: "Reference", width: 1.8 }, { label: "Recorded by", width: 1.4 }],
        rows: [...rows].sort((a, b) => a.dispositionDate.localeCompare(b.dispositionDate)).map((r) => [formatDate(r.dispositionDate), r.campus, r.category, r.disposition, formatNumber(r.quantityKg), r.reference, r.recordedBy]),
      },
      {
        kind: "table",
        heading: "Process Manual routes (Waste Disposal) — recorded vs prescribed",
        columns: [{ label: "Route", width: 0.5, align: "center" }, { label: "Waste", width: 2 }, { label: "Prescribed disposition", width: 2.6 }, { label: "Recorded on route (kg)", align: "right" }, { label: "Recorded off route (kg)", align: "right" }],
        rows: PM_BRANCHES.map((b) => {
          const inCat = rows.filter((r) => r.category === b.category);
          const on = sum(inCat.filter((r) => b.dispositions.includes(r.disposition)).map((r) => r.quantityKg));
          return [b.key, b.label, b.steps[b.steps.length - (b.key === "C" ? 2 : 1)].label, formatNumber(on), formatNumber(sum(inCat.map((r) => r.quantityKg)) - on)];
        }),
      },
      { kind: "text", heading: "Notes", text: "Supports the monthly/quarterly reports required by the Policy (UI GreenMetric, SMR and QMR preparation) and the Monthly and Quarterly Report kept for 10 years under the Waste Disposal process manual. The diversion share is computed by the system from the recorded dispositions; it is not a policy target." },
    ],
    signatories: [
      { label: "Prepared by", name: settings.reportPreparedBy, title: settings.reportPreparedByTitle },
      { label: "Approved by", name: settings.reportApprovedBy, title: settings.reportApprovedByTitle },
    ],
  };
}

export function permitsReport(data: DataSnapshot, settings: AppSettings, opts: { campus: string; generatedBy?: string }): ReportSpec {
  const permits = data.env_permits.filter((p) => !opts.campus || p.campus === opts.campus).sort((a, b) => a.permitType.localeCompare(b.permitType));
  const results = data.monitoring_results.filter((r) => permits.some((p) => p.id === r.permitId));
  return {
    title: "Environmental Permits and Registrations",
    subtitle: opts.campus || "All campuses / establishments",
    period: `Status as of ${formatDate(new Date().toISOString().slice(0, 10))}`,
    office: settings.officeName,
    generatedAt: generated(),
    generatedBy: opts.generatedBy,
    orientation: "landscape",
    notice: results.some((r) => r.isSample) ? SAMPLE_NOTICE : undefined,
    fileBase: "environmental-permits",
    sections: [
      {
        kind: "table",
        heading: "Register",
        columns: [{ label: "Type", width: 2.4 }, { label: "Permit / reg. no.", width: 1.6 }, { label: "Establishment", width: 2.6 }, { label: "Issued", width: 1 }, { label: "Expiry", width: 1 }, { label: "Status", width: 1.2 }, { label: "Legal basis", width: 2 }],
        rows: permits.map((p) => [p.permitType, p.permitNo, p.establishment || p.campus, formatDate(p.dateIssued), p.expiryDate ? formatDate(p.expiryDate) : "None stated", permitStatus(p).status, p.legalBasis]),
      },
      ...permits
        .filter((p) => p.wasteClasses.length)
        .map((p) => ({
          kind: "table" as const,
          heading: `Registered hazardous wastes — ${p.permitNo}`,
          columns: [{ label: "Waste class", width: 4 }, { label: "Waste number", width: 1 }],
          rows: p.wasteClasses.map((w) => [w.wasteClass, w.wasteNumber]),
        })),
      ...permits
        .filter((p) => p.equipment.length)
        .map((p) => ({
          kind: "table" as const,
          heading: `Air pollution source installations — ${p.permitNo}`,
          columns: ["ID", "APSI", "Capacity", "Brand", "Fuel", "APCD"].map((label) => ({ label })),
          rows: p.equipment.map((e) => [e.id, e.apsi, e.capacity, e.brand, e.fuel, e.apcd]),
        })),
      ...permits
        .filter((p) => p.effluentLimits.length)
        .map((p) => {
          const rs = results.filter((r) => r.permitId === p.id).sort((a, b) => a.sampleDate.localeCompare(b.sampleDate));
          return {
            kind: "table" as const,
            heading: `Effluent monitoring — ${p.permitNo} (${p.receivingBody})`,
            columns: [{ label: "Sampled", width: 1.2 }, ...p.effluentLimits.map((l) => ({ label: `${l.parameter} (≤ ${l.standard})`, align: "right" as const })), { label: "Check", width: 1.1 }],
            rows: rs.map((r) => {
              const ch = evaluateResult(r, p);
              return [formatDate(r.sampleDate) + (r.isSample ? " [SAMPLE]" : ""), ...ch.map((c) => (c.value === null ? "" : `${formatNumber(c.value)}${c.exceeds ? " !" : ""}`)), ch.some((c) => c.exceeds) ? "EXCEEDS" : "Within"];
            }),
            emptyText: "No monitoring results recorded.",
          };
        }),
    ],
    signatories: [
      { label: "Prepared by", name: settings.reportPreparedBy, title: settings.reportPreparedByTitle },
      { label: "Approved by", name: settings.reportApprovedBy, title: settings.reportApprovedByTitle },
    ],
  };
}

export function policyComplianceReport(data: DataSnapshot, settings: AppSettings, opts: { from: string; to: string; campus: string; generatedBy?: string }): ReportSpec {
  const list = data.policy_inspections
    .filter((i) => (!opts.campus || i.campus === opts.campus) && inRange(i.inspectionDate, opts.from, opts.to))
    .sort((a, b) => a.inspectionDate.localeCompare(b.inspectionDate));
  const events = data.event_waste_plans.filter((e) => (!opts.campus || e.campus === opts.campus) && inRange(e.eventDate, opts.from, opts.to));
  const scores = list.map((i) => inspectionScore(i));
  const avg = scores.filter((s) => s.ratio !== null);
  return {
    title: "Waste Management Policy — Compliance Monitoring Report",
    subtitle: `${opts.campus || "All campuses"} · Policy on Waste Management and Pollution Control (Green PSU for a Greener Future)`,
    period: periodLabel(opts.from, opts.to),
    office: settings.officeName,
    generatedAt: generated(),
    generatedBy: opts.generatedBy,
    orientation: "landscape",
    notice: list.some((i) => i.isSample) || events.some((e) => e.isSample) ? SAMPLE_NOTICE : undefined,
    fileBase: "policy-compliance-monitoring",
    sections: [
      {
        kind: "stats",
        items: [
          { label: "Inspections", value: String(list.length) },
          { label: "Average compliance", value: avg.length ? formatPercent(sum(avg.map((s) => s.ratio)) / avg.length, 0) : "—" },
          { label: "Recommended for recognition (IV.2)", value: String(list.filter((i) => i.recommendForRecognition).length) },
          { label: "Event waste plans", value: String(events.length) },
        ],
      },
      {
        kind: "table",
        heading: "Inspections",
        columns: [{ label: "Date", width: 1 }, { label: "Campus", width: 1.5 }, { label: "Office / unit", width: 2 }, { label: "Compliant", width: 0.8, align: "center" }, { label: "Non-compliant items", width: 3 }, { label: "Corrective actions", width: 2.4 }, { label: "Recognition", width: 0.9, align: "center" }],
        rows: list.map((i, k) => [
          formatDate(i.inspectionDate),
          i.campus,
          i.unit + (i.isSample ? " [SAMPLE]" : ""),
          `${scores[k].compliant}/${scores[k].applicable}`,
          scores[k].nonCompliant.map((key) => POLICY_CHECKLIST.find((c) => c.key === key)).map((c) => (c ? `${c.code} ${c.item}` : "")).join("; ") || "None",
          i.correctiveActions || "—",
          i.recommendForRecognition ? "Yes" : "",
        ]),
      },
      {
        kind: "table",
        heading: "Compliance by policy item",
        columns: [{ label: "Policy", width: 0.6 }, { label: "Item", width: 4 }, { label: "Compliant", align: "right" }, { label: "Non-compliant", align: "right" }, { label: "N/A", align: "right" }],
        rows: POLICY_CHECKLIST.map((c) => [c.code, c.item, list.filter((i) => i.ratings[c.key] === "Compliant").length, list.filter((i) => i.ratings[c.key] === "Non-compliant").length, list.filter((i) => i.ratings[c.key] === "N/A").length]),
      },
      {
        kind: "table",
        heading: "Event Waste Management Plans (II.4)",
        columns: [{ label: "Date", width: 1 }, { label: "Activity", width: 2.4 }, { label: "Organizer", width: 2 }, { label: "Status", width: 1.2 }, { label: "Reviewed by", width: 1.6 }, { label: "Clean-up done", width: 1, align: "center" }],
        rows: events.map((e) => [formatDate(e.eventDate), e.eventName + (e.isSample ? " [SAMPLE]" : ""), e.organizer, e.status, e.reviewedBy || "—", e.postEventCleanupDone ? "Yes" : "No"]),
      },
    ],
    signatories: [
      { label: "Prepared by", name: settings.reportPreparedBy, title: settings.reportPreparedByTitle },
      { label: "Approved by", name: settings.reportApprovedBy, title: settings.reportApprovedByTitle },
    ],
  };
}
