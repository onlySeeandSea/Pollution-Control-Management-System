"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CalendarRange, CheckCircle2, ChevronRight, Clock, FileText, PlayCircle, Plus, Search } from "lucide-react";
import { ActivityDialog } from "@/components/aop/aop-dialogs";
import { PageHeader } from "@/components/layout/page-header";
import { ReportActions, ReportDocument } from "@/components/shared/report-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/input";
import { EmptyState, Progress, StatCard } from "@/components/ui/misc";
import { activityProgress, AOP_STATUSES, aopStatusVariant, currentQuarter } from "@/lib/analytics";
import { useAuth } from "@/lib/auth/auth-provider";
import { useData } from "@/lib/data/data-provider";
import { aopAccomplishmentReport } from "@/lib/reports";
import type { AopStatus } from "@/lib/types";
import { formatNumber, formatPercent, includesText, sum } from "@/lib/utils";

export default function AopPage() {
  const { data } = useData();
  const { can, user } = useAuth();
  const plans = useMemo(() => [...data.aop_plans].sort((a, b) => b.year - a.year), [data.aop_plans]);
  const [planId, setPlanId] = useState("");
  const plan = plans.find((p) => p.id === planId) ?? plans[0];
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [level, setLevel] = useState("");
  const [newActivity, setNewActivity] = useState(false);
  const [report, setReport] = useState<0 | 1 | 2 | 3 | 4 | null>(null);
  const today = useMemo(() => new Date(), []);

  if (!plan) return <EmptyState title="No Annual Operational Plan loaded" description="An administrator can load the 2028 AOP from Settings → Data." />;

  const acts = data.aop_activities.filter((a) => a.planId === plan.id).sort((a, b) => a.seq - b.seq);
  const progress = acts.map((a) => activityProgress(a, data.aop_indicators, data.aop_accomplishments, plan.year, today));
  const filtered = progress.filter(
    (p) =>
      (!status || p.activity.status === status) &&
      (!level || p.activity.level === level) &&
      includesText([p.activity.objective, p.activity.strategy, p.activity.ppa, p.activity.responsibleUnits, ...p.indicators.map((i) => i.indicator.label)], query),
  );
  const count = (s: AopStatus) => acts.filter((a) => a.status === s).length;
  const avg = progress.length ? sum(progress.map((p) => p.ratio)) / progress.length : 0;
  const cq = currentQuarter(plan.year, today);

  return (
    <div>
      <PageHeader
        title="Annual Operational Plan"
        description="Monitor implementation of the WMPC Annual Operational Plan: quarterly targets, actual accomplishments, supporting evidence and status."
        breadcrumbs={[{ label: "Annual Operational Plan" }]}
        actions={
          <>
            {plans.length > 1 ? (
              <Select value={plan.id} onChange={(e) => setPlanId(e.target.value)} className="w-56" aria-label="Select plan">
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </Select>
            ) : null}
            {can("report") ? (
              <Button variant="outline" onClick={() => setReport(0)}>
                <FileText /> Accomplishment report
              </Button>
            ) : null}
            {can("create") ? (
              <Button onClick={() => setNewActivity(true)}>
                <Plus /> New activity
              </Button>
            ) : null}
          </>
        }
      />

      <Card className="mb-5 overflow-hidden">
        <div className="grid gap-0 lg:grid-cols-[1fr_auto]">
          <CardContent className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="gold">{plan.year}</Badge>
              <h2 className="text-lg font-semibold text-ink">
                {plan.title} — {plan.office}
              </h2>
            </div>
            <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              <div>
                <dt className="inline text-slate-500">Strategic goal: </dt>
                <dd className="inline">{plan.strategicGoal}</dd>
              </div>
              <div>
                <dt className="inline text-slate-500">Key result area: </dt>
                <dd className="inline">{plan.keyResultArea}</dd>
              </div>
              <div>
                <dt className="inline text-slate-500">Prepared by: </dt>
                <dd className="inline">
                  {plan.preparedBy}, {plan.preparedByTitle}
                </dd>
              </div>
              <div>
                <dt className="inline text-slate-500">Noted: </dt>
                <dd className="inline">
                  {plan.notedBy}, {plan.notedByTitle}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-slate-500">
              Source: {plan.source || "entered in system"} · Coverage period: January–December {plan.year} ·{" "}
              {cq === 0 ? `Plan year has not started (begins Jan 1, ${plan.year})` : cq === 4 && today.getFullYear() > plan.year ? "Plan year ended" : `Current quarter: Q${cq}`}
            </p>
          </CardContent>
          <div className="flex flex-col justify-center gap-2 border-t border-slate-100 bg-brand-50/60 px-6 py-4 lg:w-72 lg:border-l lg:border-t-0">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Overall progress</p>
            <p className="text-3xl font-semibold text-brand-800 tabular">{formatPercent(avg, 0)}</p>
            <Progress value={avg} />
            <p className="text-xs text-slate-500">Mean of KPI actual-vs-total-target ratios</p>
          </div>
        </div>
      </Card>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Not started" value={count("Not Started")} icon={<CalendarRange />} tone="neutral" />
        <StatCard label="Ongoing" value={count("Ongoing")} icon={<PlayCircle />} />
        <StatCard label="Completed" value={count("Completed")} icon={<CheckCircle2 />} tone="success" />
        <StatCard label="Delayed" value={count("Delayed")} hint={`${progress.filter((p) => p.behindSchedule).length} behind planned-to-date`} icon={<Clock />} tone="danger" />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-slate-400" />
          <Input placeholder="Search objectives, KPIs, units…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-8" aria-label="Search activities" />
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full sm:w-44" aria-label="Filter by status">
          <option value="">All statuses</option>
          {AOP_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
        <Select value={level} onChange={(e) => setLevel(e.target.value)} className="w-full sm:w-44" aria-label="Filter by level">
          <option value="">University & campus</option>
          <option value="UNIVERSITY">University</option>
          <option value="CAMPUS">Campus</option>
        </Select>
        <span className="text-sm text-slate-500">
          {filtered.length} of {acts.length} activities
        </span>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState title="No activities match the filters" />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => {
            const a = p.activity;
            const docs = data.documents.filter((d) => d.linkedType === "aop_activity" && d.linkedId === a.id).length;
            return (
              <Link key={a.id} href={`/aop/${a.id}`} className="block rounded-xl border border-slate-200 bg-white p-4 shadow-card transition hover:border-brand-300 hover:shadow-md sm:p-5">
                <div className="flex flex-wrap items-start gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-700 text-sm font-semibold text-white">{a.seq}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={aopStatusVariant(a.status)}>{a.status}</Badge>
                      <Badge>{a.level === "UNIVERSITY" ? "University" : "Campus"}</Badge>
                      {p.behindSchedule && a.status !== "Completed" ? (
                        <Badge variant="warning">
                          <AlertTriangle className="size-3" /> Behind planned-to-date
                        </Badge>
                      ) : null}
                      <span className="text-xs text-slate-500">
                        {a.responsibleUnits} · {docs} evidence file{docs === 1 ? "" : "s"}
                      </span>
                    </div>
                    <p className="mt-1.5 font-medium text-ink">{a.objective}</p>
                    <p className="mt-0.5 text-sm text-slate-500">{a.ppa}</p>
                    <div className="mt-3 grid gap-2 md:grid-cols-2">
                      {p.indicators.map((ip) => (
                        <div key={ip.indicator.id} className="rounded-lg bg-slate-50 p-2.5">
                          <p className="line-clamp-2 text-xs text-slate-600">{ip.indicator.label}</p>
                          <div className="mt-1.5 flex items-center gap-3">
                            <Progress value={ip.ratio ?? 0} tone={a.status === "Completed" ? "success" : "brand"} className="flex-1" />
                            <span className="shrink-0 text-xs font-medium text-ink tabular">
                              {formatNumber(ip.actualToDate)} / {ip.indicator.total || "—"}
                            </span>
                          </div>
                          <div className="mt-1.5 flex gap-1 text-[10px] text-slate-500">
                            {ip.quarters.map((q) => (
                              <span key={q.quarter} className="rounded bg-white px-1.5 py-0.5 ring-1 ring-slate-200">
                                Q{q.quarter}: {q.target || "—"}
                                {q.actual !== null ? <span className="font-semibold text-brand-800"> → {formatNumber(q.actual)}</span> : null}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="hidden items-center gap-2 self-center sm:flex">
                    <span className="text-lg font-semibold text-brand-800 tabular">{formatPercent(p.ratio, 0)}</span>
                    <ChevronRight className="size-5 text-slate-400" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
      {newActivity ? <ActivityDialog plan={plan} activity={null} onClose={() => setNewActivity(false)} /> : null}
      {report !== null ? <AopReportDialog quarter={report} onQuarter={setReport} onClose={() => setReport(null)} planId={plan.id} generatedBy={user?.fullName} /> : null}
    </div>
  );
}

function AopReportDialog({ quarter, onQuarter, onClose, planId, generatedBy }: { quarter: 0 | 1 | 2 | 3 | 4; onQuarter: (q: 0 | 1 | 2 | 3 | 4) => void; onClose: () => void; planId: string; generatedBy?: string }) {
  const { data, settings } = useData();
  const plan = data.aop_plans.find((p) => p.id === planId)!;
  const spec = aopAccomplishmentReport(data, plan, settings, { quarter, generatedBy });
  return (
    <Dialog
      open
      onClose={onClose}
      size="xl"
      title="AOP accomplishment report"
      description="Preview below. Print, or download as PDF or Excel."
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <Select value={String(quarter)} onChange={(e) => onQuarter(Number(e.target.value) as 0 | 1 | 2 | 3 | 4)} className="w-48" aria-label="Report period">
            <option value="0">Whole year</option>
            <option value="1">1st quarter</option>
            <option value="2">2nd quarter</option>
            <option value="3">3rd quarter</option>
            <option value="4">4th quarter</option>
          </Select>
          <ReportActions spec={spec} />
        </div>
      }
    >
      <ReportDocument spec={spec} className="border-0 p-0 shadow-none sm:p-0" />
    </Dialog>
  );
}
