"use client";

import { useMemo, useState } from "react";
import { BarChart3, CalendarRange, ClipboardCheck, FileBadge, FileText, FolderOpen, Recycle, Scale, ShieldCheck, Table2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { useLinkedLabel } from "@/components/shared/documents";
import { ReportActions, ReportDocument } from "@/components/shared/report-view";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/misc";
import { AOP_STATUSES } from "@/lib/analytics";
import { useAuth } from "@/lib/auth/auth-provider";
import { useData } from "@/lib/data/data-provider";
import { wacsStudySheets, wasteClassificationSheet } from "@/lib/export/wacs-xlsx";
import type { XSheet } from "@/lib/export/xlsx";
import { DOCUMENT_CATEGORIES } from "@/lib/reference/institution";
import {
  aopAccomplishmentReport,
  aopImplementationReport,
  documentRegisterReport,
  pcoComplianceReport,
  permitsReport,
  policyComplianceReport,
  wacsStudyReport,
  wasteDispositionReport,
  wacsSummaryReport,
  wasteGenerationReport,
} from "@/lib/reports";
import { cn, formatDate } from "@/lib/utils";

type ReportType = "aop-accomplishment" | "aop-status" | "wacs-study" | "wacs-summary" | "waste-monthly" | "waste-disposition" | "pco-compliance" | "permits" | "policy" | "documents";

const REPORTS: { type: ReportType; label: string; description: string; icon: typeof FileText }[] = [
  { type: "aop-accomplishment", label: "AOP accomplishment", description: "Planned targets vs actual accomplishments, by quarter or year", icon: CalendarRange },
  { type: "aop-status", label: "AOP implementation status", description: "Status, progress and evidence per activity", icon: BarChart3 },
  { type: "wacs-study", label: "WACS study report", description: "One study in the standardized layout with composition", icon: Recycle },
  { type: "wacs-summary", label: "WACS records summary", description: "All studies with category totals", icon: Table2 },
  { type: "waste-monthly", label: "Monthly waste generation", description: "Waste classification log for a year and campus", icon: Recycle },
  { type: "waste-disposition", label: "Waste disposition (quarterly)", description: "Weighed waste by category and disposition — Policy II.7", icon: Scale },
  { type: "permits", label: "EMB permits & monitoring", description: "Permits, registrations, expiry and effluent results", icon: FileBadge },
  { type: "policy", label: "Waste policy compliance", description: "Inspections, recognition and event waste plans", icon: ClipboardCheck },
  { type: "pco-compliance", label: "PCO compliance report", description: "Accreditation, submissions and 24-hour incident reports", icon: ShieldCheck },
  { type: "documents", label: "Document register", description: "Documents by category and linked record", icon: FolderOpen },
];

export default function ReportsPage() {
  const { data, settings } = useData();
  const { user, can } = useAuth();
  const linkedLabel = useLinkedLabel();
  const [type, setType] = useState<ReportType>("aop-accomplishment");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [campus, setCampus] = useState("");
  const [quarter, setQuarter] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [status, setStatus] = useState("");
  const [wacsStatus, setWacsStatus] = useState("");
  const [category, setCategory] = useState("");
  const plan = useMemo(() => [...data.aop_plans].sort((a, b) => b.year - a.year)[0], [data.aop_plans]);
  const studies = useMemo(() => [...data.wacs_studies].sort((a, b) => b.startDate.localeCompare(a.startDate)), [data.wacs_studies]);
  const [studyId, setStudyId] = useState("");
  const years = useMemo(() => Array.from(new Set(data.waste_generation_logs.map((l) => l.year))).sort((a, b) => b - a), [data.waste_generation_logs]);
  const [year, setYear] = useState<number>(() => years[0] ?? new Date().getFullYear());
  const study = studies.find((s) => s.id === studyId) ?? studies[0];
  const dispYears = useMemo(() => Array.from(new Set([...data.waste_dispositions.map((r) => Number(r.dispositionDate.slice(0, 4))), new Date().getFullYear()])).sort((a, b) => b - a), [data.waste_dispositions]);
  const [dispYear, setDispYear] = useState<number>(() => dispYears[0]);
  const by = user?.fullName;
  const campuses = Array.from(new Set([...settings.campuses, ...data.waste_generation_logs.map((l) => l.campus)]));

  const built = useMemo((): { spec: ReturnType<typeof wasteGenerationReport>; extra?: () => XSheet[] } | null => {
    switch (type) {
      case "aop-accomplishment":
        return plan ? { spec: aopAccomplishmentReport(data, plan, settings, { quarter, generatedBy: by }) } : null;
      case "aop-status":
        return plan ? { spec: aopImplementationReport(data, plan, settings, { status, generatedBy: by }) } : null;
      case "wacs-study":
        return study ? { spec: wacsStudyReport(study, data, settings, by), extra: () => wacsStudySheets(study, data.wacs_entries.filter((e) => e.studyId === study.id)) } : null;
      case "wacs-summary":
        return { spec: wacsSummaryReport(data, settings, { from, to, campus, status: wacsStatus, generatedBy: by }) };
      case "waste-monthly":
        return {
          spec: wasteGenerationReport(data, settings, { year, campus, generatedBy: by }),
          extra: () => [wasteClassificationSheet(data.waste_generation_logs.filter((l) => l.year === year && (!campus || l.campus === campus)), settings.buildings, `Waste Classification — ${campus || "All campuses"} — ${year}`)],
        };
      case "pco-compliance":
        return { spec: pcoComplianceReport(data, settings, { from, to, campus, generatedBy: by }) };
      case "waste-disposition":
        return { spec: wasteDispositionReport(data, settings, { year: dispYear, quarter, campus, generatedBy: by }) };
      case "permits":
        return { spec: permitsReport(data, settings, { campus, generatedBy: by }) };
      case "policy":
        return { spec: policyComplianceReport(data, settings, { from, to, campus, generatedBy: by }) };
      case "documents":
        return { spec: documentRegisterReport(data.documents, settings, linkedLabel, { from, to, category, generatedBy: by }) };
    }
  }, [type, plan, data, settings, quarter, by, status, study, from, to, campus, wacsStatus, year, category, linkedLabel, dispYear]);

  const showDates = type === "wacs-summary" || type === "pco-compliance" || type === "documents" || type === "policy";
  const showCampus = ["wacs-summary", "waste-monthly", "pco-compliance", "waste-disposition", "permits", "policy"].includes(type);

  if (!can("report")) return <EmptyState title="You do not have permission to generate reports" />;

  return (
    <div>
      <PageHeader
        title="Reports and Analytics"
        description="Institutional reports with the official PSU seal, generated from the records in the system. Print, or export to PDF or Excel."
        breadcrumbs={[{ label: "Reports and Analytics" }]}
      />
      <div className="grid gap-5 xl:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <Card>
            <CardContent className="p-2">
              <ul className="space-y-1" role="listbox" aria-label="Report type">
                {REPORTS.map((r) => {
                  const Icon = r.icon;
                  const active = r.type === type;
                  return (
                    <li key={r.type}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => setType(r.type)}
                        className={cn("flex w-full items-start gap-3 rounded-lg p-3 text-left transition cursor-pointer", active ? "bg-brand-700 text-white" : "hover:bg-slate-50")}
                      >
                        <Icon className={cn("mt-0.5 size-4 shrink-0", active ? "text-gold-300" : "text-brand-600")} />
                        <span>
                          <span className="block text-sm font-medium">{r.label}</span>
                          <span className={cn("block text-xs", active ? "text-brand-100" : "text-slate-500")}>{r.description}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Filters</p>
              {type === "aop-accomplishment" ? (
                <Field label="Period" htmlFor="r-q">
                  <Select id="r-q" value={String(quarter)} onChange={(e) => setQuarter(Number(e.target.value) as 0 | 1 | 2 | 3 | 4)}>
                    <option value="0">Whole year {plan?.year}</option>
                    {[1, 2, 3, 4].map((q) => (
                      <option key={q} value={q}>
                        Quarter {q}
                      </option>
                    ))}
                  </Select>
                </Field>
              ) : null}
              {type === "waste-disposition" ? (
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Year" htmlFor="r-dyear">
                    <Select id="r-dyear" value={String(dispYear)} onChange={(e) => setDispYear(Number(e.target.value))}>
                      {dispYears.map((y) => (
                        <option key={y}>{y}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Quarter" htmlFor="r-dq">
                    <Select id="r-dq" value={String(quarter)} onChange={(e) => setQuarter(Number(e.target.value) as 0 | 1 | 2 | 3 | 4)}>
                      <option value="0">Whole year</option>
                      {[1, 2, 3, 4].map((q) => (
                        <option key={q} value={q}>
                          Quarter {q}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
              ) : null}
              {type === "aop-status" ? (
                <Field label="Status" htmlFor="r-status">
                  <Select id="r-status" value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="">All statuses</option>
                    {AOP_STATUSES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </Select>
                </Field>
              ) : null}
              {type === "wacs-study" ? (
                <Field label="WACS study" htmlFor="r-study">
                  <Select id="r-study" value={study?.id ?? ""} onChange={(e) => setStudyId(e.target.value)}>
                    {studies.map((s) => (
                      <option key={s.id} value={s.id}>
                        {formatDate(s.startDate)} — {s.title}
                      </option>
                    ))}
                  </Select>
                </Field>
              ) : null}
              {type === "wacs-summary" ? (
                <Field label="Status" htmlFor="r-wstatus">
                  <Select id="r-wstatus" value={wacsStatus} onChange={(e) => setWacsStatus(e.target.value)}>
                    <option value="">All</option>
                    <option>Draft</option>
                    <option>Submitted</option>
                  </Select>
                </Field>
              ) : null}
              {type === "waste-monthly" ? (
                <Field label="Year" htmlFor="r-year">
                  <Select id="r-year" value={String(year)} onChange={(e) => setYear(Number(e.target.value))}>
                    {(years.length ? years : [year]).map((y) => (
                      <option key={y}>{y}</option>
                    ))}
                  </Select>
                </Field>
              ) : null}
              {type === "documents" ? (
                <Field label="Category" htmlFor="r-cat">
                  <Select id="r-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="">All categories</option>
                    {DOCUMENT_CATEGORIES.map((c) => (
                      <option key={c.name}>{c.name}</option>
                    ))}
                  </Select>
                </Field>
              ) : null}
              {showCampus ? (
                <Field label="Campus" htmlFor="r-campus">
                  <Select id="r-campus" value={campus} onChange={(e) => setCampus(e.target.value)}>
                    <option value="">All campuses</option>
                    {campuses.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </Select>
                </Field>
              ) : null}
              {showDates ? (
                <div className="grid grid-cols-2 gap-2">
                  <Field label="From" htmlFor="r-from">
                    <Input id="r-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
                  </Field>
                  <Field label="To" htmlFor="r-to">
                    <Input id="r-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
                  </Field>
                </div>
              ) : null}
              {!["aop-accomplishment", "aop-status", "wacs-study", "wacs-summary", "waste-monthly", "documents"].includes(type) && !showCampus && !showDates ? <p className="text-sm text-slate-500">No filters for this report.</p> : null}
              <p className="text-xs text-slate-500">Signatories are set in Settings → Report signatories.</p>
            </CardContent>
          </Card>
        </div>
        <div className="min-w-0 space-y-3">
          {built ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-slate-500">Preview</p>
                <ReportActions spec={built.spec} extraSheets={built.extra} />
              </div>
              <ReportDocument spec={built.spec} />
            </>
          ) : (
            <Card>
              <EmptyState title="Nothing to report yet" description={type.startsWith("wacs") ? "Create a WACS study first." : "Load the Annual Operational Plan in Settings → Data."} />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
