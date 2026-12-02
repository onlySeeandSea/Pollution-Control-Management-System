"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Eye, Paperclip, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { ComplianceDialog, FilesDialog, OfficerDialog } from "@/components/pco/pco-dialogs";
import { formRecord, isoToLocalInput, localInputToIso, RecordFormDialog, toStringValues, type FieldDef, type FormValues } from "@/components/shared/record-form";
import { readQueryParam, useTable } from "@/components/shared/use-table";
import { Badge, SampleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFeedback } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/input";
import { EmptyState, Pagination, Tabs } from "@/components/ui/misc";
import { SortTH, Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { useAuth } from "@/lib/auth/auth-provider";
import { useData } from "@/lib/data/data-provider";
import {
  COMPLIANCE_RECORD_TYPES,
  FACILITY_TYPES,
  INCIDENT_TYPES,
  JD_BASIC_QUALIFICATIONS,
  JD_COMPETENCIES,
  JD_COMPETENCY_LEGEND,
  JD_COMPETENCY_REQUIREMENTS,
  JD_DECISION_AUTHORITY,
  JD_DUTIES,
  JD_HEADER,
  JD_LIABILITY,
  JD_REPORTING_STAFF,
  JD_REPORTING_TO,
  JD_SKILL_INDICATORS,
  JD_TRAINING,
} from "@/lib/reference/pco-jd";
import { accreditationInfo, complianceStatus, dutyLabel, incidentTimeliness } from "@/lib/reports";
import type { ComplianceRecord, EnvFacility, IncidentReport, PcoOfficer } from "@/lib/types";
import { formatDate, formatDateTime, todayStr } from "@/lib/utils";

type Tab = "duties" | "officers" | "compliance" | "incidents" | "facilities";

export default function PcoPage() {
  const { data } = useData();
  const [tab, setTab] = useState<Tab>("duties");
  useEffect(() => {
    const t = readQueryParam("tab") as Tab;
    if (["duties", "officers", "compliance", "incidents", "facilities"].includes(t)) setTab(t);
  }, []);
  const change = (t: Tab) => {
    setTab(t);
    window.history.replaceState(null, "", `/pco?tab=${t}`);
  };
  return (
    <div>
      <PageHeader
        title="Pollution Control Officer"
        description="Duties and qualifications from the Campus Pollution Control Officer Job Description, officer profiles, compliance submissions, 24-hour incident reports and environmental facilities."
        breadcrumbs={[{ label: "Pollution Control Officer" }]}
      />
      <Tabs
        className="mb-5"
        value={tab}
        onChange={change}
        tabs={[
          { value: "duties", label: "Duties & qualifications" },
          { value: "officers", label: "Officers", count: data.pco_officers.length },
          { value: "compliance", label: "Compliance records", count: data.compliance_records.length },
          { value: "incidents", label: "Incident reports", count: data.incident_reports.length },
          { value: "facilities", label: "Facilities", count: data.env_facilities.length },
        ]}
      />
      {tab === "duties" ? <DutiesTab /> : null}
      {tab === "officers" ? <OfficersTab /> : null}
      {tab === "compliance" ? <ComplianceTab /> : null}
      {tab === "incidents" ? <IncidentsTab /> : null}
      {tab === "facilities" ? <FacilitiesTab /> : null}
    </div>
  );
}

/* ------------------------------ Duties (JD) ------------------------------ */

function DutiesTab() {
  return (
    <div className="grid gap-5 xl:grid-cols-3">
      <div className="space-y-5 xl:col-span-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Key responsibilities and authorities</CardTitle>
              <CardDescription>
                Source: {JD_HEADER.manual} · Section: {JD_HEADER.section} · Job title: {JD_HEADER.jobTitle} · Revision {JD_HEADER.revisionCode}
              </CardDescription>
            </div>
            <Badge variant="brand">Read-only reference</Badge>
          </CardHeader>
          <CardContent>
            <p className="mb-3 text-sm font-medium text-slate-700">The accredited campus-level PCO shall perform the following duties and responsibilities:</p>
            <ol className="space-y-3">
              {JD_DUTIES.map((d) => (
                <li key={d.no} className="flex gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-800">{d.no}</span>
                  <div className="text-sm text-slate-700">
                    <p>{d.text}</p>
                    {d.items ? (
                      <ol className="mt-1.5 list-[lower-alpha] space-y-1 pl-5 text-slate-600">
                        {d.items.map((i) => (
                          <li key={i}>{i}</li>
                        ))}
                      </ol>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">{JD_LIABILITY}</p>
            <p className="mt-3 rounded-lg bg-brand-50 p-3 text-sm text-brand-900 ring-1 ring-brand-100">
              Duties 4, 6, 8–10 and 13 are tracked against the EMB permits in{" "}
              <Link href="/compliance" className="font-medium underline">
                Environmental Compliance
              </Link>
              . Note: duty 6 cites DAO 2004-36; the Hazardous Waste Generator Registration cites DAO 2013-22, which revised DAO 2004-36.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Competencies (desired level 4)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <TableWrap>
              <Table>
                <THead>
                  <TR>
                    <TH>Group</TH>
                    <TH>Competency</TH>
                    <TH className="text-center">Desired level</TH>
                  </TR>
                </THead>
                <TBody>
                  {JD_COMPETENCIES.map((c) => (
                    <TR key={c.key}>
                      <TD className="whitespace-nowrap text-xs text-slate-500">{c.group}</TD>
                      <TD>{c.label}</TD>
                      <TD className="text-center font-semibold">{c.desired}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </TableWrap>
            <div className="grid gap-3 sm:grid-cols-2">
              {JD_SKILL_INDICATORS.map((s) => (
                <div key={s.skill} className="rounded-lg border border-slate-200 p-3 text-sm">
                  <p className="font-medium text-ink">{s.skill}</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-slate-600">
                    {s.indicators.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Legend (competency level)</p>
              <ul className="space-y-1 text-xs text-slate-600">
                {[5, 4, 3, 2, 1].map((n) => (
                  <li key={n}>
                    <span className="mr-2 font-semibold text-ink">{n}</span>
                    {JD_COMPETENCY_LEGEND[n]}
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
      <div className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle>Reporting lines</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-700">
            <p>
              <span className="font-medium text-ink">Reporting to:</span> {JD_REPORTING_TO}
            </p>
            <p>
              <span className="font-medium text-ink">Reporting staff:</span> {JD_REPORTING_STAFF}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Decision-making authority</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
              {JD_DECISION_AUTHORITY.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Minimum qualifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-700">
            <div>
              <p className="font-medium text-ink">Basic qualifications</p>
              <ol className="mt-1 list-[lower-alpha] space-y-1 pl-5">
                {JD_BASIC_QUALIFICATIONS.map((q) => (
                  <li key={q.key}>{q.text}</li>
                ))}
              </ol>
            </div>
            {(["A", "B"] as const).map((c) => (
              <div key={c}>
                <p className="font-medium text-ink">Category {c} campuses (any of)</p>
                <ol className="mt-1 list-[lower-alpha] space-y-1 pl-5">
                  {JD_COMPETENCY_REQUIREMENTS[c].map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ol>
              </div>
            ))}
            <p className="rounded-md bg-slate-50 p-2 text-xs text-slate-500">The JD does not list which PSU campuses are Category A or B; set it per officer.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Training and continuous education</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
              {JD_TRAINING.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ------------------------------ Officers ------------------------------ */

function OfficersTab() {
  const { data, remove } = useData();
  const { can } = useAuth();
  const { confirm, toast } = useFeedback();
  const [dialog, setDialog] = useState<{ officer: PcoOfficer | null } | null>(null);
  const [campus, setCampus] = useState("");
  const list = useMemo(() => data.pco_officers.filter((o) => !campus || o.campus === campus), [data.pco_officers, campus]);
  const t = useTable(list, {
    search: (o) => [o.fullName, o.campus, o.accreditationNo, o.designation],
    sorters: { name: (o) => o.fullName, campus: (o) => o.campus, renewal: (o) => accreditationInfo(o.accreditationDate).renewal || "9999" },
    initialSort: { key: "name", dir: "asc" },
  });
  const campuses = Array.from(new Set(data.pco_officers.map((o) => o.campus)));

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-slate-400" />
            <Input placeholder="Search officers…" value={t.query} onChange={(e) => t.setQuery(e.target.value)} className="pl-8" aria-label="Search officers" />
          </div>
          <Select value={campus} onChange={(e) => setCampus(e.target.value)} className="w-full sm:w-56" aria-label="Filter by campus">
            <option value="">All campuses</option>
            {campuses.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </div>
        {can("create") ? (
          <Button onClick={() => setDialog({ officer: null })}>
            <Plus /> Add officer
          </Button>
        ) : null}
      </CardHeader>
      {t.filtered.length === 0 ? (
        <EmptyState title="No officers found" description="Add a Pollution Control Officer profile to track training, accreditation and compliance." />
      ) : (
        <TableWrap>
          <Table>
            <THead>
              <TR>
                <SortTH label="Name" sortKey="name" sort={t.sort} onSort={t.onSort} />
                <SortTH label="Campus" sortKey="campus" sort={t.sort} onSort={t.onSort} />
                <TH>Category</TH>
                <TH>Basic PCO training</TH>
                <TH>Accreditation</TH>
                <SortTH label="Renewal (3 yrs)" sortKey="renewal" sort={t.sort} onSort={t.onSort} />
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {t.rows.map((o) => {
                const a = accreditationInfo(o.accreditationDate);
                return (
                  <TR key={o.id}>
                    <TD>
                      <Link href={`/pco/${o.id}`} className="font-medium text-brand-800 hover:underline">
                        {o.fullName}
                      </Link>{" "}
                      <SampleBadge show={!!o.isSample} />
                      <p className="text-xs text-slate-500">{o.designation}</p>
                    </TD>
                    <TD>{o.campus}</TD>
                    <TD>{o.campusCategory || "—"}</TD>
                    <TD>{o.basicTrainingDate ? formatDate(o.basicTrainingDate) : <Badge variant="warning">Not recorded</Badge>}</TD>
                    <TD>{o.accreditationNo || "—"}</TD>
                    <TD>
                      {a.renewal ? formatDate(a.renewal) : "—"}{" "}
                      <Badge variant={a.status === "Valid" ? "success" : a.status === "Renewal due soon" ? "warning" : a.status === "Renewal overdue" ? "danger" : "neutral"}>{a.status}</Badge>
                    </TD>
                    <TD className="text-right">
                      <div className="flex justify-end gap-1">
                        <Link href={`/pco/${o.id}`} className="inline-flex size-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100" aria-label={`Open ${o.fullName}`} title="Open profile">
                          <Eye className="size-4" />
                        </Link>
                        {can("edit") ? (
                          <Button size="iconSm" variant="ghost" onClick={() => setDialog({ officer: o })} aria-label={`Edit ${o.fullName}`} title="Edit">
                            <Pencil />
                          </Button>
                        ) : null}
                        {can("delete") ? (
                          <Button
                            size="iconSm"
                            variant="ghost"
                            className="hover:text-red-600"
                            aria-label={`Delete ${o.fullName}`}
                            title="Delete"
                            onClick={async () => {
                              if (await confirm({ title: "Delete officer profile?", description: `${o.fullName} and their training records will be deleted. Compliance records are kept.`, destructive: true, confirmLabel: "Delete" })) {
                                await remove("pco_officers", o.id, { audit: `Deleted PCO profile of ${o.fullName}` });
                                toast.success("Officer deleted");
                              }
                            }}
                          >
                            <Trash2 />
                          </Button>
                        ) : null}
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </TableWrap>
      )}
      <Pagination page={t.page} pageCount={t.pageCount} onPage={t.setPage} total={t.filtered.length} pageSize={t.pageSize} />
      {dialog ? <OfficerDialog officer={dialog.officer} onClose={() => setDialog(null)} /> : null}
    </Card>
  );
}

/* ------------------------------ Compliance ------------------------------ */

function ComplianceTab() {
  const { data, update, remove } = useData();
  const { can } = useAuth();
  const { confirm, toast } = useFeedback();
  const [dialog, setDialog] = useState<{ record: ComplianceRecord | null } | null>(null);
  const [files, setFiles] = useState<ComplianceRecord | null>(null);
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const list = useMemo(
    () => data.compliance_records.filter((r) => (!status || complianceStatus(r) === status) && (!type || r.recordType === type)),
    [data.compliance_records, status, type],
  );
  const t = useTable(list, {
    search: (r) => [r.title, r.recordType, r.campus, r.periodCovered, r.remarks],
    sorters: { due: (r) => r.dueDate || "9999", type: (r) => r.recordType, title: (r) => r.title },
    initialSort: { key: "due", dir: "asc" },
  });
  const officerName = (id: string) => data.pco_officers.find((o) => o.id === id)?.fullName ?? "—";
  const docCount = (id: string) => data.documents.filter((d) => d.linkedType === "compliance_record" && d.linkedId === id).length;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-slate-400" />
            <Input placeholder="Search records…" value={t.query} onChange={(e) => t.setQuery(e.target.value)} className="pl-8" aria-label="Search compliance records" />
          </div>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full sm:w-44" aria-label="Filter by status">
            <option value="">All statuses</option>
            {["Open", "Due soon", "Overdue", "Submitted"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
          <Select value={type} onChange={(e) => setType(e.target.value)} className="w-full sm:w-64" aria-label="Filter by type">
            <option value="">All record types</option>
            {COMPLIANCE_RECORD_TYPES.map((c) => (
              <option key={c.type}>{c.type}</option>
            ))}
          </Select>
        </div>
        {can("create") ? (
          <Button onClick={() => setDialog({ record: null })}>
            <Plus /> New record
          </Button>
        ) : null}
      </CardHeader>
      {t.filtered.length === 0 ? (
        <EmptyState title="No compliance records" description="Track CMRs, SMRs, manifests, permits and other submissions named in the JD." />
      ) : (
        <TableWrap>
          <Table>
            <THead>
              <TR>
                <SortTH label="Type" sortKey="type" sort={t.sort} onSort={t.onSort} />
                <SortTH label="Title" sortKey="title" sort={t.sort} onSort={t.onSort} />
                <TH>Campus / PCO</TH>
                <SortTH label="Due" sortKey="due" sort={t.sort} onSort={t.onSort} />
                <TH>Submitted</TH>
                <TH>Status</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {t.rows.map((r) => {
                const st = complianceStatus(r);
                return (
                  <TR key={r.id}>
                    <TD className="max-w-56">
                      <p className="text-sm">{r.recordType}</p>
                      <p className="text-xs text-slate-500">JD duty {dutyLabel(r.dutyNo)}</p>
                    </TD>
                    <TD>
                      <span className="font-medium text-ink">{r.title}</span> <SampleBadge show={!!r.isSample} />
                      {r.periodCovered ? <p className="text-xs text-slate-500">{r.periodCovered}</p> : null}
                    </TD>
                    <TD>
                      <p>{r.campus}</p>
                      <p className="text-xs text-slate-500">{officerName(r.officerId)}</p>
                    </TD>
                    <TD className="whitespace-nowrap">{formatDate(r.dueDate)}</TD>
                    <TD className="whitespace-nowrap">{formatDate(r.submittedDate)}</TD>
                    <TD>
                      <Badge variant={st === "Submitted" ? "success" : st === "Overdue" ? "danger" : st === "Due soon" ? "warning" : "neutral"}>{st}</Badge>
                      {r.status !== "Submitted" ? <p className="mt-0.5 text-xs text-slate-500">{r.status}</p> : null}
                    </TD>
                    <TD className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="iconSm" variant="ghost" onClick={() => setFiles(r)} aria-label={`Files for ${r.title}`} title="Supporting files">
                          <Paperclip />
                          {docCount(r.id) ? <span className="text-[10px]">{docCount(r.id)}</span> : null}
                        </Button>
                        {can("edit") && r.status !== "Submitted" ? (
                          <Button
                            size="iconSm"
                            variant="ghost"
                            title="Mark submitted today"
                            aria-label={`Mark ${r.title} submitted`}
                            onClick={async () => {
                              await update("compliance_records", r.id, { status: "Submitted", submittedDate: todayStr() }, { audit: `Marked "${r.title}" as submitted` });
                              toast.success("Marked as submitted");
                            }}
                          >
                            <CheckCircle2 />
                          </Button>
                        ) : null}
                        {can("edit") ? (
                          <Button size="iconSm" variant="ghost" onClick={() => setDialog({ record: r })} aria-label={`Edit ${r.title}`} title="Edit">
                            <Pencil />
                          </Button>
                        ) : null}
                        {can("delete") ? (
                          <Button
                            size="iconSm"
                            variant="ghost"
                            className="hover:text-red-600"
                            aria-label={`Delete ${r.title}`}
                            title="Delete"
                            onClick={async () => {
                              if (await confirm({ title: "Delete compliance record?", description: `"${r.title}" will be deleted. Attached files stay in Document Management, unlinked.`, destructive: true, confirmLabel: "Delete" })) {
                                await remove("compliance_records", r.id, { audit: `Deleted compliance record "${r.title}"` });
                                toast.success("Record deleted");
                              }
                            }}
                          >
                            <Trash2 />
                          </Button>
                        ) : null}
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </TableWrap>
      )}
      <Pagination page={t.page} pageCount={t.pageCount} onPage={t.setPage} total={t.filtered.length} pageSize={t.pageSize} />
      {dialog ? <ComplianceDialog record={dialog.record} onClose={() => setDialog(null)} /> : null}
      {files ? (
        <FilesDialog
          linkedType="compliance_record"
          linkedId={files.id}
          title={`Files — ${files.title}`}
          category={files.recordType.startsWith("Compliance Monitoring") ? "Compliance Monitoring Report (CMR)" : files.recordType.startsWith("Self-Monitoring") ? "Self-Monitoring Report (SMR)" : "Other"}
          campus={files.campus}
          onClose={() => setFiles(null)}
        />
      ) : null}
    </Card>
  );
}

/* ------------------------------ Incidents ------------------------------ */

function IncidentsTab() {
  const { data, settings, create, update, remove } = useData();
  const { can } = useAuth();
  const { confirm, toast } = useFeedback();
  const [dialog, setDialog] = useState<{ record: IncidentReport | null } | null>(null);
  const [files, setFiles] = useState<IncidentReport | null>(null);
  const t = useTable(data.incident_reports, {
    search: (i) => [i.incidentType, i.campus, i.location, i.causes, i.description],
    sorters: { date: (i) => i.occurredAt, type: (i) => i.incidentType },
    initialSort: { key: "date", dir: "desc" },
  });
  const fields: FieldDef[] = [
    { key: "incidentType", label: "Incident type (JD duties 12–13)", type: "select", required: true, options: [...INCIDENT_TYPES], wide: true },
    { key: "occurredAt", label: "Date/time of incident (or of securing results, for exceedances)", type: "datetime", required: true, wide: true },
    { key: "campus", label: "Campus", type: "select", required: true, options: settings.campuses },
    { key: "officerId", label: "Reporting PCO", type: "select", options: data.pco_officers.map((o) => ({ value: o.id, label: `${o.fullName} — ${o.campus}` })) },
    { key: "location", label: "Location / facility", type: "text", wide: true },
    { key: "causes", label: "Cause(s) of the incident", type: "textarea", required: true, wide: true },
    { key: "description", label: "Description of the incident", type: "textarea", required: true, wide: true },
    { key: "estimatedAmountReleased", label: "Estimated amount of chemicals / hazardous wastes / emissions / effluents released", type: "text", wide: true },
    { key: "interimMeasures", label: "Interim / contingency measures to mitigate negative impacts", type: "textarea", wide: true },
    {
      key: "reportedToEmbAt",
      label: "Written report submitted to EMB Regional Office",
      type: "datetime",
      validate: (v, all) => (v && all.occurredAt && new Date(v) < new Date(all.occurredAt) ? "Report time cannot be before the incident." : ""),
    },
    { key: "status", label: "Status", type: "select", required: true, options: ["Open", "Reported", "Closed"] },
  ];
  const keys = fields.map((f) => f.key);
  const toInitial = (r: IncidentReport | null): FormValues => {
    if (!r) return { ...Object.fromEntries(keys.map((k) => [k, ""])), status: "Open" };
    const v = toStringValues(r, keys);
    v.occurredAt = isoToLocalInput(r.occurredAt);
    v.reportedToEmbAt = isoToLocalInput(r.reportedToEmbAt);
    return v;
  };

  return (
    <div className="space-y-4">
      <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
        JD duties 12–13: report in writing within <strong>24 hours</strong> to the concerned EMB Regional Office any breakdown of a pollution source/control facility or monitoring
        instrument, any release of chemicals or hazardous wastes, and any exceedance of effluent/emission standards. The report shall include date/time, cause(s), and a description with
        the estimated amount released and interim/contingency measures.
      </p>
      <Card>
        <CardHeader>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-slate-400" />
            <Input placeholder="Search incidents…" value={t.query} onChange={(e) => t.setQuery(e.target.value)} className="pl-8" aria-label="Search incidents" />
          </div>
          {can("create") ? (
            <Button onClick={() => setDialog({ record: null })}>
              <Plus /> New incident report
            </Button>
          ) : null}
        </CardHeader>
        {t.filtered.length === 0 ? (
          <EmptyState title="No incident reports" description="Record environmental incidents and exceedances to track the 24-hour reporting requirement." />
        ) : (
          <TableWrap>
            <Table>
              <THead>
                <TR>
                  <SortTH label="Date/time" sortKey="date" sort={t.sort} onSort={t.onSort} />
                  <SortTH label="Type" sortKey="type" sort={t.sort} onSort={t.onSort} />
                  <TH>Campus / location</TH>
                  <TH>Reported to EMB</TH>
                  <TH>24-hour check</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <TBody>
                {t.rows.map((i) => {
                  const tl = incidentTimeliness(i);
                  const hoursOpen = (Date.now() - new Date(i.occurredAt).getTime()) / 3_600_000;
                  return (
                    <TR key={i.id}>
                      <TD className="whitespace-nowrap">{formatDateTime(i.occurredAt)}</TD>
                      <TD className="max-w-64">
                        {i.incidentType} <SampleBadge show={!!i.isSample} />
                        <p className="text-xs text-slate-500">{i.causes}</p>
                      </TD>
                      <TD>
                        {i.campus}
                        <p className="text-xs text-slate-500">{i.location}</p>
                      </TD>
                      <TD className="whitespace-nowrap">{formatDateTime(i.reportedToEmbAt, "Not yet")}</TD>
                      <TD>
                        {tl.onTime === null ? (
                          <Badge variant={hoursOpen > 24 ? "danger" : "warning"}>{hoursOpen > 24 ? "Past 24 h — not reported" : `${Math.max(0, 24 - hoursOpen).toFixed(0)} h left`}</Badge>
                        ) : (
                          <Badge variant={tl.onTime ? "success" : "danger"}>{tl.onTime ? `On time (${tl.hours?.toFixed(1)} h)` : `Late (${tl.hours?.toFixed(1)} h)`}</Badge>
                        )}
                      </TD>
                      <TD>
                        <Badge variant={i.status === "Closed" ? "success" : i.status === "Reported" ? "brand" : "warning"}>{i.status}</Badge>
                      </TD>
                      <TD className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button size="iconSm" variant="ghost" onClick={() => setFiles(i)} aria-label="Incident files" title="Supporting files">
                            <Paperclip />
                          </Button>
                          {can("edit") ? (
                            <Button size="iconSm" variant="ghost" onClick={() => setDialog({ record: i })} aria-label="Edit incident" title="Edit">
                              <Pencil />
                            </Button>
                          ) : null}
                          {can("delete") ? (
                            <Button
                              size="iconSm"
                              variant="ghost"
                              className="hover:text-red-600"
                              aria-label="Delete incident"
                              title="Delete"
                              onClick={async () => {
                                if (await confirm({ title: "Delete incident report?", destructive: true, confirmLabel: "Delete" })) {
                                  await remove("incident_reports", i.id, { audit: "Deleted incident report" });
                                  toast.success("Incident report deleted");
                                }
                              }}
                            >
                              <Trash2 />
                            </Button>
                          ) : null}
                        </div>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </TableWrap>
        )}
        <Pagination page={t.page} pageCount={t.pageCount} onPage={t.setPage} total={t.filtered.length} pageSize={t.pageSize} />
      </Card>
      {dialog ? (
        <RecordFormDialog
          open
          onClose={() => setDialog(null)}
          title={dialog.record ? "Edit incident report" : "New incident report"}
          fields={fields}
          initial={toInitial(dialog.record)}
          onSubmit={async (v) => {
            const patch = formRecord<Omit<IncidentReport, "id" | "createdAt" | "updatedAt">>(v, { occurredAt: localInputToIso(v.occurredAt), reportedToEmbAt: localInputToIso(v.reportedToEmbAt), status: v.status as IncidentReport["status"] });
            if (dialog.record) await update("incident_reports", dialog.record.id, patch, { audit: "Updated incident report" });
            else await create("incident_reports", patch, { audit: `Recorded incident: ${v.incidentType}` });
            toast.success("Incident report saved");
          }}
        />
      ) : null}
      {files ? <FilesDialog linkedType="incident_report" linkedId={files.id} title="Incident report files" category="Incident / Exceedance Report" campus={files.campus} onClose={() => setFiles(null)} /> : null}
    </div>
  );
}

/* ------------------------------ Facilities ------------------------------ */

function FacilitiesTab() {
  const { data, settings, create, update, remove } = useData();
  const { can } = useAuth();
  const { confirm, toast } = useFeedback();
  const [dialog, setDialog] = useState<{ record: EnvFacility | null } | null>(null);
  const [type, setType] = useState("");
  const list = useMemo(() => data.env_facilities.filter((f) => !type || f.facilityType === type), [data.env_facilities, type]);
  const t = useTable(list, {
    search: (f) => [f.name, f.campus, f.location, f.facilityType, f.remarks],
    sorters: { name: (f) => f.name, campus: (f) => f.campus, inspected: (f) => f.lastInspectionDate || "0" },
    initialSort: { key: "campus", dir: "asc" },
  });
  const fields: FieldDef[] = [
    { key: "facilityType", label: "Facility type (JD duty 5 a–e)", type: "select", required: true, options: [...FACILITY_TYPES], wide: true },
    { key: "name", label: "Facility name", type: "text", required: true },
    { key: "campus", label: "Campus", type: "select", required: true, options: settings.campuses },
    { key: "location", label: "Location", type: "text" },
    { key: "condition", label: "Condition", type: "select", required: true, options: ["Operational", "Needs maintenance", "Not operational", "Under construction", "Planned"] },
    { key: "lastInspectionDate", label: "Last inspection", type: "date" },
    { key: "remarks", label: "Remarks", type: "textarea", wide: true },
  ];
  const keys = fields.map((f) => f.key);
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-slate-400" />
            <Input placeholder="Search facilities…" value={t.query} onChange={(e) => t.setQuery(e.target.value)} className="pl-8" aria-label="Search facilities" />
          </div>
          <Select value={type} onChange={(e) => setType(e.target.value)} className="w-full sm:w-72" aria-label="Filter by facility type">
            <option value="">All facility types</option>
            {FACILITY_TYPES.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </Select>
        </div>
        {can("create") ? (
          <Button onClick={() => setDialog({ record: null })}>
            <Plus /> Add facility
          </Button>
        ) : null}
      </CardHeader>
      {t.filtered.length === 0 ? (
        <EmptyState title="No facilities registered" description="Register wastewater treatment, air pollution control, hazardous waste storage, solid waste and monitoring facilities (JD duty 5)." />
      ) : (
        <TableWrap>
          <Table>
            <THead>
              <TR>
                <SortTH label="Facility" sortKey="name" sort={t.sort} onSort={t.onSort} />
                <SortTH label="Campus" sortKey="campus" sort={t.sort} onSort={t.onSort} />
                <TH>Condition</TH>
                <SortTH label="Last inspection" sortKey="inspected" sort={t.sort} onSort={t.onSort} />
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {t.rows.map((f) => (
                <TR key={f.id}>
                  <TD>
                    <span className="font-medium text-ink">{f.name}</span> <SampleBadge show={!!f.isSample} />
                    <p className="text-xs text-slate-500">
                      {f.facilityType}
                      {f.location ? ` · ${f.location}` : ""}
                    </p>
                  </TD>
                  <TD>{f.campus}</TD>
                  <TD>
                    <Badge variant={f.condition === "Operational" ? "success" : f.condition === "Needs maintenance" ? "warning" : f.condition === "Not operational" ? "danger" : "neutral"}>{f.condition}</Badge>
                  </TD>
                  <TD>{formatDate(f.lastInspectionDate)}</TD>
                  <TD className="text-right">
                    <div className="flex justify-end gap-1">
                      {can("edit") ? (
                        <Button size="iconSm" variant="ghost" onClick={() => setDialog({ record: f })} aria-label={`Edit ${f.name}`} title="Edit">
                          <Pencil />
                        </Button>
                      ) : null}
                      {can("delete") ? (
                        <Button
                          size="iconSm"
                          variant="ghost"
                          className="hover:text-red-600"
                          aria-label={`Delete ${f.name}`}
                          title="Delete"
                          onClick={async () => {
                            if (await confirm({ title: "Delete facility?", description: f.name, destructive: true, confirmLabel: "Delete" })) {
                              await remove("env_facilities", f.id, { audit: `Deleted facility ${f.name}` });
                              toast.success("Facility deleted");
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
      <Pagination page={t.page} pageCount={t.pageCount} onPage={t.setPage} total={t.filtered.length} pageSize={t.pageSize} />
      {dialog ? (
        <RecordFormDialog
          open
          onClose={() => setDialog(null)}
          title={dialog.record ? "Edit facility" : "Add facility"}
          fields={fields}
          initial={dialog.record ? toStringValues(dialog.record, keys) : { ...Object.fromEntries(keys.map((k) => [k, ""])), condition: "Operational" }}
          onSubmit={async (v) => {
            const patch = formRecord<Omit<EnvFacility, "id" | "createdAt" | "updatedAt">>(v, { condition: v.condition as EnvFacility["condition"] });
            if (dialog.record) await update("env_facilities", dialog.record.id, patch, { audit: `Updated facility ${v.name}` });
            else await create("env_facilities", patch, { audit: `Added facility ${v.name}` });
            toast.success("Facility saved");
          }}
        />
      ) : null}
    </Card>
  );
}
