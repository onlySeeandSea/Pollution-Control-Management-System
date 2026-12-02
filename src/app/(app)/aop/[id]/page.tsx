"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { AccomplishmentDialog, ActivityDialog, IndicatorDialog } from "@/components/aop/aop-dialogs";
import { PageHeader } from "@/components/layout/page-header";
import { LinkedDocuments } from "@/components/shared/documents";
import { ReportActions, ReportDocument } from "@/components/shared/report-view";
import { Badge, SampleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { useFeedback } from "@/components/ui/feedback";
import { Field, Input, Select } from "@/components/ui/input";
import { EmptyState, Progress } from "@/components/ui/misc";
import { Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { activityProgress, AOP_STATUSES, aopStatusVariant, quarterEnd } from "@/lib/analytics";
import { useAuth } from "@/lib/auth/auth-provider";
import { useData } from "@/lib/data/data-provider";
import { WASTE_PROFILING_ACTIVITY_SEQ } from "@/lib/reference/aop-2028";
import { aopAccomplishmentReport } from "@/lib/reports";
import type { AopAccomplishment, AopActivity, AopIndicator, AopStatus } from "@/lib/types";
import { formatDate, formatNumber, formatPercent } from "@/lib/utils";

export default function ActivityPage() {
  const { id } = useParams<{ id: string }>();
  const { data } = useData();
  const activity = data.aop_activities.find((a) => a.id === id);
  if (!activity)
    return (
      <EmptyState
        title="Activity not found"
        action={
          <Link href="/aop" className="text-sm font-medium text-brand-700 hover:underline">
            Back to the plan
          </Link>
        }
      />
    );
  return <ActivityView activity={activity} />;
}

function ActivityView({ activity }: { activity: AopActivity }) {
  const { data, update, remove } = useData();
  const { can, user } = useAuth();
  const { toast, confirm } = useFeedback();
  const plan = data.aop_plans.find((p) => p.id === activity.planId);
  const year = plan?.year ?? new Date().getFullYear();
  const prog = activityProgress(activity, data.aop_indicators, data.aop_accomplishments, year);
  const indicators = prog.indicators.map((p) => p.indicator);
  const accs = data.aop_accomplishments.filter((a) => a.activityId === activity.id).sort((a, b) => a.quarter - b.quarter || a.implementationDate.localeCompare(b.implementationDate));
  const [editActivity, setEditActivity] = useState(false);
  const [indDialog, setIndDialog] = useState<{ ind: AopIndicator | null } | null>(null);
  const [accDialog, setAccDialog] = useState<{ rec: AopAccomplishment | null; q?: 1 | 2 | 3 | 4 } | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [statusDraft, setStatusDraft] = useState<{ status: AopStatus; responsiblePerson: string; targetDate: string }>({
    status: activity.status,
    responsiblePerson: activity.responsiblePerson,
    targetDate: activity.targetDate,
  });
  const statusDirty = statusDraft.status !== activity.status || statusDraft.responsiblePerson !== activity.responsiblePerson || statusDraft.targetDate !== activity.targetDate;
  const isWasteProfiling = activity.seq === WASTE_PROFILING_ACTIVITY_SEQ && plan?.source === "AOP for WMPC 2028.docx";

  return (
    <div>
      <PageHeader
        title={`Activity ${activity.seq}`}
        description={activity.ppa}
        breadcrumbs={[{ label: "Annual Operational Plan", href: "/aop" }, { label: `Activity ${activity.seq}` }]}
        actions={
          <>
            <Link href="/aop" className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium hover:bg-slate-50">
              <ArrowLeft className="size-4" /> Plan
            </Link>
            {can("report") ? (
              <Button variant="outline" onClick={() => setShowReport(true)}>
                <FileText /> Report
              </Button>
            ) : null}
            {can("edit") ? (
              <Button variant="outline" onClick={() => setEditActivity(true)}>
                <Pencil /> Edit details
              </Button>
            ) : null}
            {can("edit") ? (
              <Button onClick={() => setAccDialog({ rec: null })} disabled={!indicators.length}>
                <Plus /> Record accomplishment
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={aopStatusVariant(activity.status)}>{activity.status}</Badge>
                <Badge>{activity.level === "UNIVERSITY" ? "University" : "Campus"}</Badge>
                {prog.behindSchedule && activity.status !== "Completed" ? (
                  <Badge variant="warning">
                    <AlertTriangle className="size-3" /> Behind planned-to-date
                  </Badge>
                ) : null}
              </div>
              <span className="text-2xl font-semibold text-brand-800 tabular">{formatPercent(prog.ratio, 0)}</span>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                {[
                  ["Objectives", activity.objective],
                  ["Strategies", activity.strategy],
                  ["Programs / Projects / Activities", activity.ppa],
                  ["Expected outcome / outputs", activity.expectedOutcome],
                  ["Responsible work units", activity.responsibleUnits],
                  ["SDG / CHED Goal / ILO / SG", activity.sdgGoal || "— (blank in source)"],
                  ["Key result area", plan?.keyResultArea ?? ""],
                  ["Remarks", activity.remarks || "—"],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{k}</dt>
                    <dd className="mt-0.5 whitespace-pre-line text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
              {isWasteProfiling ? (
                <p className="mt-4 rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
                  This activity is implemented through the Waste Analysis and Characterization Study.{" "}
                  <Link href="/wacs" className="font-medium underline">
                    Open WACS Management
                  </Link>{" "}
                  ({data.wacs_studies.filter((s) => s.status === "Submitted").length} submitted studies).
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Planned versus actual</CardTitle>
                <CardDescription>Quarterly plan targets from the AOP and recorded accomplishments.</CardDescription>
              </div>
              {can("edit") ? (
                <Button size="sm" variant="secondary" onClick={() => setIndDialog({ ind: null })}>
                  <Plus /> Add KPI
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-5">
              {prog.indicators.length === 0 ? <p className="text-sm text-slate-500">No KPI defined.</p> : null}
              {prog.indicators.map((ip) => (
                <div key={ip.indicator.id} className="rounded-lg border border-slate-200">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink">{ip.indicator.label}</p>
                      <p className="text-xs text-slate-500">
                        Baseline 2027: {ip.indicator.baseline || "—"} · Measured as {ip.indicator.aggregation === "sustain" ? "sustained level (latest quarter)" : "cumulative total"}
                      </p>
                    </div>
                    {can("edit") ? (
                      <Button size="iconSm" variant="ghost" onClick={() => setIndDialog({ ind: ip.indicator })} aria-label="Edit KPI" title="Edit KPI & targets">
                        <Pencil />
                      </Button>
                    ) : null}
                  </div>
                  <TableWrap>
                    <Table className="text-xs">
                      <THead>
                        <TR>
                          <TH></TH>
                          {ip.quarters.map((q) => (
                            <TH key={q.quarter} className="text-center">
                              Q{q.quarter}
                              <span className="block font-normal normal-case text-slate-400">ends {formatDate(`${year}-${String(q.quarter * 3).padStart(2, "0")}-${quarterEnd(year, q.quarter).getDate()}`)}</span>
                            </TH>
                          ))}
                          <TH className="text-center">Total</TH>
                        </TR>
                      </THead>
                      <TBody>
                        <TR>
                          <TD className="font-medium">Target</TD>
                          {ip.quarters.map((q) => (
                            <TD key={q.quarter} className="text-center">
                              {q.target || "—"}
                            </TD>
                          ))}
                          <TD className="text-center font-semibold">{ip.indicator.total || "—"}</TD>
                        </TR>
                        <TR>
                          <TD className="font-medium">Actual</TD>
                          {ip.quarters.map((q) => (
                            <TD key={q.quarter} className="text-center">
                              {q.actual !== null ? (
                                <span className={q.targetNum !== null && q.actual < q.targetNum ? "font-semibold text-amber-700" : "font-semibold text-emerald-700"}>{formatNumber(q.actual)}</span>
                              ) : can("edit") ? (
                                <button type="button" className="text-brand-700 hover:underline cursor-pointer" onClick={() => setAccDialog({ rec: null, q: q.quarter })}>
                                  + add
                                </button>
                              ) : (
                                "—"
                              )}
                            </TD>
                          ))}
                          <TD className="text-center font-semibold">{formatNumber(ip.actualToDate)}</TD>
                        </TR>
                      </TBody>
                    </Table>
                  </TableWrap>
                  <div className="flex items-center gap-3 p-3">
                    <Progress value={ip.ratio ?? 0} className="flex-1" tone={ip.ratio === 1 ? "success" : "brand"} />
                    <span className="text-xs font-medium tabular">{ip.ratio === null ? "—" : formatPercent(ip.ratio, 0)} of total target</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Accomplishments</CardTitle>
                <CardDescription>Actual accomplishments with implementation date and remarks.</CardDescription>
              </div>
            </CardHeader>
            {accs.length === 0 ? (
              <CardContent className="text-sm text-slate-500">No accomplishments recorded yet.</CardContent>
            ) : (
              <TableWrap>
                <Table>
                  <THead>
                    <TR>
                      <TH>Quarter</TH>
                      <TH>KPI</TH>
                      <TH className="text-center">Actual</TH>
                      <TH>Accomplishment</TH>
                      <TH>Date</TH>
                      <TH className="text-right">Actions</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {accs.map((a) => (
                      <TR key={a.id}>
                        <TD>
                          <Badge variant="brand">Q{a.quarter}</Badge>
                        </TD>
                        <TD className="max-w-48 text-xs text-slate-600">{indicators.find((i) => i.id === a.indicatorId)?.label}</TD>
                        <TD className="text-center font-semibold">{formatNumber(a.actualValue)}</TD>
                        <TD className="max-w-md">
                          {a.accomplishment} <SampleBadge show={!!a.isSample} />
                          {a.remarks ? <p className="text-xs text-slate-500">{a.remarks}</p> : null}
                        </TD>
                        <TD className="whitespace-nowrap">{formatDate(a.implementationDate)}</TD>
                        <TD className="text-right">
                          <div className="flex justify-end gap-1">
                            {can("edit") ? (
                              <Button size="iconSm" variant="ghost" onClick={() => setAccDialog({ rec: a })} aria-label="Edit accomplishment">
                                <Pencil />
                              </Button>
                            ) : null}
                            {can("delete") ? (
                              <Button
                                size="iconSm"
                                variant="ghost"
                                className="hover:text-red-600"
                                aria-label="Delete accomplishment"
                                onClick={async () => {
                                  if (await confirm({ title: "Delete accomplishment?", description: `Q${a.quarter}: ${a.accomplishment.slice(0, 120)}`, destructive: true, confirmLabel: "Delete" })) {
                                    await remove("aop_accomplishments", a.id, { audit: `Deleted Q${a.quarter} accomplishment of activity ${activity.seq}` });
                                    toast.success("Accomplishment deleted");
                                  }
                                }}
                              >
                                <Trash2 />
                              </Button>
                            ) : null}
                          </div>
                        </TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </TableWrap>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Implementation status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Field label="Status" htmlFor="act-status" hint="Not Started / Ongoing / Completed / Delayed is a monitoring convention of this system.">
                <Select
                  id="act-status"
                  value={statusDraft.status}
                  disabled={!can("edit")}
                  onChange={(e) => setStatusDraft((s) => ({ ...s, status: e.target.value as AopStatus }))}
                >
                  {AOP_STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Responsible person" htmlFor="act-person">
                <Input id="act-person" value={statusDraft.responsiblePerson} disabled={!can("edit")} onChange={(e) => setStatusDraft((s) => ({ ...s, responsiblePerson: e.target.value }))} />
              </Field>
              <Field label="Target completion date" htmlFor="act-target">
                <Input id="act-target" type="date" value={statusDraft.targetDate} disabled={!can("edit")} onChange={(e) => setStatusDraft((s) => ({ ...s, targetDate: e.target.value }))} />
              </Field>
              {can("edit") ? (
                <Button
                  className="w-full"
                  disabled={!statusDirty}
                  onClick={async () => {
                    if (statusDraft.status === "Completed" && prog.ratio < 1) {
                      const ok = await confirm({
                        title: "Mark as Completed?",
                        description: `Recorded accomplishments reach ${formatPercent(prog.ratio, 0)} of the total target. Mark it completed anyway?`,
                        confirmLabel: "Mark completed",
                      });
                      if (!ok) return;
                    }
                    await update("aop_activities", activity.id, statusDraft, { audit: `Activity ${activity.seq}: status ${activity.status} → ${statusDraft.status}` });
                    toast.success("Status updated");
                  }}
                >
                  Save status
                </Button>
              ) : null}
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <LinkedDocuments linkedType="aop_activity" linkedId={activity.id} defaultCategory="AOP Accomplishment Evidence" title="Supporting evidence" />
            </CardContent>
          </Card>
        </div>
      </div>

      {editActivity && plan ? <ActivityDialog plan={plan} activity={activity} onClose={() => setEditActivity(false)} /> : null}
      {indDialog ? <IndicatorDialog activity={activity} indicator={indDialog.ind} onClose={() => setIndDialog(null)} /> : null}
      {accDialog ? <AccomplishmentDialog activity={activity} indicators={indicators} record={accDialog.rec} presetQuarter={accDialog.q} onClose={() => setAccDialog(null)} /> : null}
      {showReport && plan ? (
        <ActivityReport planId={plan.id} activityId={activity.id} generatedBy={user?.fullName} onClose={() => setShowReport(false)} />
      ) : null}
    </div>
  );
}

function ActivityReport({ planId, activityId, generatedBy, onClose }: { planId: string; activityId: string; generatedBy?: string; onClose: () => void }) {
  const { data, settings } = useData();
  const plan = data.aop_plans.find((p) => p.id === planId)!;
  const spec = aopAccomplishmentReport(data, plan, settings, { quarter: 0, activityId, generatedBy });
  return (
    <Dialog open onClose={onClose} size="xl" title="Activity accomplishment report" footer={<ReportActions spec={spec} />}>
      <ReportDocument spec={spec} className="border-0 p-0 shadow-none sm:p-0" />
    </Dialog>
  );
}
