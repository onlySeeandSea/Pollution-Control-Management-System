"use client";

import { useMemo, type ReactNode } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarClock,
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  FileBadge,
  Clock,
  FileText,
  FolderOpen,
  ListChecks,
  Plus,
  Recycle,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { BarList, ChartCard, ColumnChart, DonutChart } from "@/components/charts/charts";
import { PsuLogo } from "@/components/layout/app-shell";
import { Badge, SampleBadge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress, StatCard } from "@/components/ui/misc";
import { activityProgress, computeWacs, monthlyTotals, quarterEnd, wacsCategoryTotals } from "@/lib/analytics";
import { useAuth } from "@/lib/auth/auth-provider";
import { useData } from "@/lib/data/data-provider";
import { MONTHS, WC_CLASSIFICATIONS } from "@/lib/reference/wacs-form";
import { evaluateResult, permitStatus, smrDeadlines } from "@/lib/compliance";
import { accreditationInfo, complianceStatus } from "@/lib/reports";
import { daysBetween, formatDate, formatDateTime, formatKg, formatNumber, formatPercent, parseDate, sum, toDateInput as todayInput } from "@/lib/utils";

const STATUS_COLORS: Record<string, string> = { "Not Started": "#94a3b8", Ongoing: "#1f3bcc", Completed: "#2f9e44", Delayed: "#d9480f" };

export default function DashboardPage() {
  const { data, settings } = useData();
  const { user, can } = useAuth();
  const today = useMemo(() => new Date(), []);
  const plan = useMemo(() => [...data.aop_plans].sort((a, b) => b.year - a.year)[0], [data.aop_plans]);
  const activities = useMemo(() => data.aop_activities.filter((a) => a.planId === plan?.id).sort((a, b) => a.seq - b.seq), [data.aop_activities, plan]);
  const progress = useMemo(
    () => activities.map((a) => activityProgress(a, data.aop_indicators, data.aop_accomplishments, plan?.year ?? today.getFullYear(), today)),
    [activities, data.aop_indicators, data.aop_accomplishments, plan, today],
  );
  const statusCount = (s: string) => activities.filter((a) => a.status === s).length;

  const latestStudy = useMemo(
    () => [...data.wacs_studies].filter((s) => s.status === "Submitted").sort((a, b) => b.startDate.localeCompare(a.startDate))[0],
    [data.wacs_studies],
  );
  const latestComp = useMemo(() => (latestStudy ? wacsCategoryTotals(computeWacs(data.wacs_entries.filter((e) => e.studyId === latestStudy.id))) : []), [latestStudy, data.wacs_entries]);

  const logYear = useMemo(() => {
    const years = Array.from(new Set(data.waste_generation_logs.map((l) => l.year))).sort((a, b) => b - a);
    return years[0];
  }, [data.waste_generation_logs]);
  const yearLogs = data.waste_generation_logs.filter((l) => l.year === logYear);
  const monthly = monthlyTotals(yearLogs);
  const byClass = WC_CLASSIFICATIONS.map((c) => ({ name: c.name, color: c.color, values: MONTHS.map((_, m) => sum(yearLogs.filter((l) => l.classification === c.name && l.month === m + 1).map((l) => l.amountKg))) }));

  const compliance = data.compliance_records.map((r) => ({ r, st: complianceStatus(r, today) }));
  const overdue = compliance.filter((c) => c.st === "Overdue");
  const dueSoon = compliance.filter((c) => c.st === "Due soon");
  const openIncidents = data.incident_reports.filter((i) => i.status !== "Closed");
  const accreditation = data.pco_officers.map((o) => ({ o, a: accreditationInfo(o.accreditationDate, today) }));
  const accredited = accreditation.filter((x) => x.a.status === "Valid" || x.a.status === "Renewal due soon").length;

  // Upcoming schedule items from real records.
  const upcoming = useMemo(() => {
    const items: { date: string; title: string; kind: string; href: string; sample?: boolean }[] = [];
    for (const { r } of compliance) if (r.status !== "Submitted" && r.dueDate) items.push({ date: r.dueDate, title: r.title, kind: r.recordType, href: "/pco?tab=compliance", sample: r.isSample });
    for (const { o, a } of accreditation) if (a.renewal) items.push({ date: a.renewal, title: `Accreditation renewal — ${o.fullName}`, kind: "PCO accreditation (every 3 years)", href: `/pco/${o.id}`, sample: o.isSample });
    if (plan)
      for (const q of [1, 2, 3, 4] as const) {
        const end = quarterEnd(plan.year, q);
        items.push({ date: `${plan.year}-${String(q * 3).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}`, title: `End of Q${q} ${plan.year} — AOP quarterly targets`, kind: plan.title, href: "/aop" });
      }
    for (const p of data.env_permits) {
      if (p.expiryDate) items.push({ date: p.expiryDate, title: `Permit renewal deadline — ${p.permitNo}`, kind: `${p.permitType} (file on or before expiry)`, href: `/compliance/permits/${p.id}`, sample: p.isSample });
    }
    if (data.env_permits.some((p) => p.smrQuarterly)) {
      const nums = data.env_permits.filter((p) => p.smrQuarterly).map((p) => p.permitNo).join(", ");
      for (const d of [...smrDeadlines(today.getFullYear() - 1), ...smrDeadlines(today.getFullYear())])
        items.push({ date: d.due, title: `SMR due — Q${d.quarter} (${d.coverage})`, kind: `Quarterly SMR: ${nums}`, href: "/compliance" });
    }
    for (const e of data.event_waste_plans) if (e.status === "Submitted" || e.status === "Returned for revision") items.push({ date: e.eventDate, title: `Event waste plan review — ${e.eventName}`, kind: "Policy II.4 (before the activity)", href: "/compliance?tab=events", sample: e.isSample });
    for (const a of activities) if (a.targetDate && a.status !== "Completed") items.push({ date: a.targetDate, title: `Activity ${a.seq} target date`, kind: "AOP activity", href: `/aop/${a.id}` });
    return items
      .filter((i) => {
        const d = parseDate(i.date);
        return d && daysBetween(today, d) >= -1;
      })
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 6);
  }, [compliance, accreditation, plan, activities, today, data.env_permits, data.event_waste_plans]);

  const recentLogs = [...data.audit_logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 7);
  const draftStudies = data.wacs_studies.filter((s) => s.status === "Draft");
  const permitStatuses = data.env_permits.map((p) => ({ p, s: permitStatus(p, today) }));
  const exceedances = data.monitoring_results.filter((r) => evaluateResult(r, data.env_permits.find((p) => p.id === r.permitId)).some((c) => c.exceeds) && !r.incidentId);
  const pendingEvents = data.event_waste_plans.filter((e) => e.status === "Submitted");
  const followUps = data.policy_inspections.filter((i) => i.followUpDate && i.followUpDate >= todayInput(today));
  const delayed = activities.filter((a) => a.status === "Delayed");
  const behind = progress.filter((p) => p.behindSchedule && p.activity.status !== "Completed");
  const sampleCount =
    data.pco_officers.filter((x) => x.isSample).length + data.wacs_studies.filter((x) => x.isSample).length + data.aop_accomplishments.filter((x) => x.isSample).length;

  const avgProgress = progress.length ? sum(progress.map((p) => p.ratio)) / progress.length : 0;

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-900 via-brand-800 to-brand-700 p-5 text-white shadow-card sm:p-6">
        <div className="absolute -right-10 -top-16 size-56 rounded-full bg-gold-400/15" aria-hidden />
        <div className="relative flex flex-wrap items-center gap-4">
          <PsuLogo size={64} className="rounded-2xl" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-gold-300">{settings.institutionName}</p>
            <h1 className="text-xl font-semibold sm:text-2xl">Pollution Control Management System</h1>
            <p className="text-sm text-brand-100/85">
              {settings.officeName} · Welcome, {user?.fullName}
            </p>
          </div>
          {plan ? (
            <div className="w-full rounded-xl bg-white/10 p-3 ring-1 ring-white/15 sm:w-72">
              <div className="flex items-center justify-between text-xs text-brand-100">
                <span>{plan.title}</span>
                <span className="font-semibold text-white tabular">{formatPercent(avgProgress, 0)}</span>
              </div>
              <Progress value={avgProgress} tone="gold" className="mt-2 bg-white/15" />
              <p className="mt-1.5 text-[11px] text-brand-100/80">Average progress of all KPIs against their total targets</p>
            </div>
          ) : null}
        </div>
      </section>

      {sampleCount > 0 ? (
        <p className="flex items-start gap-2 rounded-lg border border-fuchsia-200 bg-fuchsia-50 px-3 py-2 text-xs text-fuchsia-800">
          <SampleBadge /> Statistics include records marked SAMPLE (fictitious demonstration data). An administrator can remove them in Settings → Data.
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="AOP activities" value={activities.length} hint={plan ? `${plan.title}` : "No plan loaded"} icon={<CalendarRange />} href="/aop" />
        <StatCard label="Completed" value={statusCount("Completed")} hint={`${statusCount("Ongoing")} ongoing · ${statusCount("Not Started")} not started`} icon={<CheckCircle2 />} tone="success" href="/aop" />
        <StatCard label="Delayed / behind" value={delayed.length + behind.filter((b) => b.activity.status !== "Delayed").length} hint="Set as Delayed, or below planned-to-date" icon={<AlertTriangle />} tone={delayed.length + behind.length ? "danger" : "neutral"} href="/aop" />
        <StatCard label="WACS studies" value={data.wacs_studies.length} hint={`${draftStudies.length} draft · ${data.wacs_studies.length - draftStudies.length} submitted`} icon={<Recycle />} tone="gold" href="/wacs" />
        <StatCard label="Waste recorded" value={formatKg(sum(yearLogs.map((l) => l.amountKg)), 0)} hint={logYear ? `Monthly classification log, ${logYear}` : "No monthly records"} icon={<ListChecks />} tone="success" href="/wacs/monthly" />
        <StatCard
          label="EMB permits valid"
          value={`${permitStatuses.filter((x) => x.s.status !== "Expired").length}/${data.env_permits.length}`}
          hint={`${permitStatuses.filter((x) => x.s.status === "Renewal due soon").length} due for renewal · ${data.documents.length} documents`}
          icon={<FileBadge />}
          tone={permitStatuses.some((x) => x.s.status === "Expired") ? "danger" : "neutral"}
          href="/compliance"
        />
        <StatCard label="Accredited PCOs" value={`${accredited}/${data.pco_officers.length}`} hint="Renewal every 3 years (JD)" icon={<ShieldCheck />} href="/pco?tab=officers" />
        <StatCard label="Compliance overdue" value={overdue.length} hint={`${dueSoon.length} due within 14 days`} icon={<Clock />} tone={overdue.length ? "danger" : "neutral"} href="/pco?tab=compliance" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <ChartCard
          title="AOP implementation status"
          description={plan ? `${activities.length} activities in the ${plan.year} plan` : undefined}
          table={{ columns: ["Status", "Activities"], rows: Object.keys(STATUS_COLORS).map((s) => [s, statusCount(s)]) }}
        >
          <DonutChart
            items={Object.entries(STATUS_COLORS).map(([name, color]) => ({ name, color, value: statusCount(name) }))}
            centerLabel="activities"
            centerValue={String(activities.length)}
          />
        </ChartCard>
        <ChartCard
          className="xl:col-span-2"
          title="Progress per activity (actual vs total target)"
          description="Mean of each activity's KPI progress. Sustain-type KPIs use the latest quarter."
          table={{ columns: ["#", "Activity", "Progress %"], rows: progress.map((p) => [p.activity.seq, p.activity.ppa, Math.round(p.ratio * 100)]) }}
        >
          <BarList
            items={progress.map((p) => ({ label: `${p.activity.seq}. ${p.activity.objective.slice(0, 60)}${p.activity.objective.length > 60 ? "…" : ""}`, value: p.ratio * 100, color: STATUS_COLORS[p.activity.status] }))}
            max={100}
            valueFormat={(v) => `${Math.round(v)}%`}
          />
        </ChartCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title={`Monthly waste generation${logYear ? ` — ${logYear}` : ""}`}
          description="From the Waste Classification log (kg), stacked by classification"
          table={{ columns: ["Month", ...WC_CLASSIFICATIONS.map((c) => c.name), "Total"], rows: MONTHS.map((m, i) => [m, ...byClass.map((s) => s.values[i]), monthly[i]]) }}
          action={
            <Link href="/wacs/monthly" className="text-xs font-medium text-brand-700 hover:underline">
              Open log
            </Link>
          }
        >
          <ColumnChart categories={MONTHS.map((m) => m.slice(0, 3))} series={byClass} unit="kg" ariaLabel="Monthly waste generation by classification" />
        </ChartCard>
        <ChartCard
          title="Waste composition — latest WACS"
          description={latestStudy ? latestStudy.title : "No submitted WACS study yet"}
          table={{ columns: ["Category", "kg", "Share"], rows: latestComp.map((c) => [c.label, c.total, formatPercent(c.share)]) }}
        >
          {latestStudy ? (
            <>
              <DonutChart
                items={latestComp.map((c) => ({ name: c.label, value: c.total, color: c.color }))}
                centerLabel="kg, 5 days"
                centerValue={formatNumber(sum(latestComp.map((c) => c.total)), 0)}
                size={150}
                valueFormat={(v) => `${formatNumber(v, 1)} kg`}
              />
              <div className="mt-3 flex items-center gap-2">
                <SampleBadge show={!!latestStudy.isSample} />
                <Link href={`/wacs/${latestStudy.id}`} className="text-xs font-medium text-brand-700 hover:underline">
                  View study
                </Link>
              </div>
            </>
          ) : (
            <p className="py-8 text-center text-sm text-slate-500">Submit a WACS study to see its composition here.</p>
          )}
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="size-4 text-brand-600" /> Upcoming schedules
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {upcoming.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">Nothing scheduled.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {upcoming.map((u) => {
                  const d = daysBetween(today, parseDate(u.date) as Date);
                  return (
                    <li key={u.title + u.date}>
                      <Link href={u.href} className="flex items-start gap-3 px-5 py-3 hover:bg-slate-50">
                        <div className="w-12 shrink-0 rounded-md bg-brand-50 py-1 text-center">
                          <p className="text-[10px] font-semibold uppercase text-brand-700">{formatDate(u.date).split(" ")[0]}</p>
                          <p className="text-sm font-semibold text-brand-900 tabular">{parseDate(u.date)?.getDate()}</p>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ink">{u.title}</p>
                          <p className="truncate text-xs text-slate-500">
                            {u.kind} · {d === 0 ? "today" : d > 0 ? `in ${d} days` : "yesterday"}
                          </p>
                        </div>
                        <SampleBadge show={!!u.sample} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ListChecks className="size-4 text-brand-600" /> Pending tasks & reminders
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            {overdue.map(({ r }) => (
              <Reminder key={r.id} tone="danger" href="/pco?tab=compliance" sample={r.isSample}>
                Overdue: {r.title} (due {formatDate(r.dueDate)})
              </Reminder>
            ))}
            {openIncidents.map((i) => (
              <Reminder key={i.id} tone="danger" href="/pco?tab=incidents" sample={i.isSample}>
                Open incident: {i.incidentType} — written report to EMB required within 24 hours (JD duties 12–13)
              </Reminder>
            ))}
            {exceedances.map((r) => (
              <Reminder key={r.id} tone="danger" href="/compliance?tab=monitoring" sample={r.isSample}>
                Effluent results sampled {formatDate(r.sampleDate)} exceed permit standards — 24-hour written report to EMB (JD duty 13)
              </Reminder>
            ))}
            {permitStatuses
              .filter((x) => x.s.status === "Renewal due soon" || x.s.status === "Expired")
              .map(({ p, s }) => (
                <Reminder key={p.id} tone={s.status === "Expired" ? "danger" : "warning"} href={`/compliance/permits/${p.id}`} sample={p.isSample}>
                  {p.permitNo}: {s.status} ({formatDate(p.expiryDate)}) — file renewal on or before expiry
                </Reminder>
              ))}
            {pendingEvents.map((e) => (
              <Reminder key={e.id} tone="warning" href="/compliance?tab=events" sample={e.isSample}>
                Event Waste Management Plan awaiting SWMPC review: {e.eventName} ({formatDate(e.eventDate)})
              </Reminder>
            ))}
            {followUps.map((i) => (
              <Reminder key={i.id} tone="neutral" href="/compliance?tab=inspections" sample={i.isSample}>
                Policy inspection follow-up: {i.unit} ({formatDate(i.followUpDate)})
              </Reminder>
            ))}
            {draftStudies.map((s) => (
              <Reminder key={s.id} tone="warning" href={`/wacs/${s.id}/edit`} sample={s.isSample}>
                WACS draft to complete: {s.title}
              </Reminder>
            ))}
            {accreditation
              .filter((x) => x.a.status !== "Valid")
              .map(({ o, a }) => (
                <Reminder key={o.id} tone={a.status === "Renewal due soon" ? "warning" : "neutral"} href={`/pco/${o.id}`} sample={o.isSample}>
                  {o.fullName}: {a.status}
                  {a.renewal ? ` (${formatDate(a.renewal)})` : " — 40-hour Basic PCO Training and accreditation required"}
                </Reminder>
              ))}
            {dueSoon.map(({ r }) => (
              <Reminder key={r.id} tone="warning" href="/pco?tab=compliance" sample={r.isSample}>
                Due soon: {r.title} ({formatDate(r.dueDate)})
              </Reminder>
            ))}
            <Reminder tone="info">CMRs and SMRs must be signed by the PCO, certified by the Managing Head, and notarized before submission (JD duty 11).</Reminder>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="size-4 text-brand-600" /> Recently updated
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {recentLogs.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">No activity recorded yet. Changes you make will appear here.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentLogs.map((l) => (
                  <li key={l.id} className="px-5 py-2.5">
                    <p className="text-sm text-ink">{l.summary}</p>
                    <p className="text-xs text-slate-500">
                      {l.actor} · {formatDateTime(l.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick actions</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {can("create") ? <QuickLink href="/wacs/new" icon={<Plus />} label="New WACS study" /> : null}
          {can("edit") ? <QuickLink href="/aop" icon={<CalendarRange />} label="Record AOP accomplishment" /> : null}
          {can("upload") ? <QuickLink href="/documents?upload=1" icon={<Upload />} label="Upload document" /> : null}
          {can("create") ? <QuickLink href="/compliance?tab=inspections" icon={<ClipboardCheck />} label="Policy inspection" /> : null}
          <QuickLink href="/reports" icon={<FileText />} label="Generate a report" />
        </CardContent>
      </Card>
    </div>
  );
}

function Reminder({ children, tone, href, sample }: { children: ReactNode; tone: "danger" | "warning" | "info" | "neutral"; href?: string; sample?: boolean }) {
  const variant = tone === "danger" ? "danger" : tone === "warning" ? "warning" : tone === "info" ? "brand" : "neutral";
  const label = tone === "danger" ? "Action" : tone === "warning" ? "Soon" : tone === "info" ? "Note" : "Info";
  const body = (
    <div className="flex items-start gap-2">
      <Badge variant={variant} className="mt-0.5">
        {label}
      </Badge>
      <span className="min-w-0 flex-1 text-slate-700">{children}</span>
      <SampleBadge show={!!sample} />
    </div>
  );
  return href ? (
    <Link href={href} className="block rounded-md p-1 -m-1 hover:bg-slate-50">
      {body}
    </Link>
  ) : (
    body
  );
}

function QuickLink({ href, icon, label }: { href: string; icon: ReactNode; label: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm font-medium text-ink transition hover:border-brand-300 hover:bg-brand-50 [&_svg]:size-4 [&_svg]:text-brand-700">
      {icon}
      {label}
    </Link>
  );
}
