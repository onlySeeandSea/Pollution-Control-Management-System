"use client";

import { useMemo, useState } from "react";
import { Award, CheckCircle2, Paperclip, Pencil, Plus, Search, Trash2, XCircle } from "lucide-react";
import { FilesDialog } from "@/components/pco/pco-dialogs";
import { formRecord, RecordFormDialog, toStringValues, type FieldDef } from "@/components/shared/record-form";
import { useTable } from "@/components/shared/use-table";
import { Badge, SampleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { useFeedback } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState, Pagination, Progress } from "@/components/ui/misc";
import { SortTH, Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { useAuth } from "@/lib/auth/auth-provider";
import { inspectionScore } from "@/lib/compliance";
import { useData } from "@/lib/data/data-provider";
import {
  POLICY_CHECKLIST,
  POLICY_HEADER,
  POLICY_PROVISIONS,
  POLICY_RECOGNITION,
  POLICY_RESPONSIBLE,
  POLICY_SANCTIONS,
  POLICY_WASTE_CATEGORIES,
} from "@/lib/reference/waste-policy";
import type { EventPlanStatus, EventWastePlan, InspectionRating, PolicyInspection } from "@/lib/types";
import { cn, formatDate, todayStr } from "@/lib/utils";

/* ------------------------------ Policy reference ------------------------------ */

export function PolicyReference() {
  return (
    <div className="grid gap-5 xl:grid-cols-3">
      <div className="space-y-5 xl:col-span-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{POLICY_HEADER.title}</CardTitle>
              <CardDescription>
                {POLICY_HEADER.program}. Basis: {POLICY_HEADER.basis}. {POLICY_HEADER.revision}.
              </CardDescription>
            </div>
            <Badge variant="brand">Read-only reference</Badge>
          </CardHeader>
          <CardContent>
            <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">Effectivity: {POLICY_HEADER.effectivity}</p>
            <ol className="space-y-4">
              {POLICY_PROVISIONS.map((p) => (
                <li key={p.code} className="flex gap-3">
                  <span className="flex h-6 min-w-11 shrink-0 items-center justify-center rounded-md bg-brand-50 px-1.5 text-xs font-semibold text-brand-800">{p.code}</span>
                  <div className="text-sm text-slate-700">
                    <p className="font-medium text-ink">{p.title}</p>
                    <p className="mt-0.5">{p.text}</p>
                    {p.points ? (
                      <ul className="mt-1.5 list-disc space-y-1 pl-5 text-slate-600">
                        {p.points.map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Waste segregation categories (II.7)</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {POLICY_WASTE_CATEGORIES.map((c) => (
              <div key={c.key} className="rounded-lg border border-slate-200 p-3 text-sm">
                <p className="flex items-center gap-2 font-medium text-ink">
                  <span className="size-3 rounded-sm" style={{ background: c.color }} aria-hidden />
                  {c.label}
                </p>
                <p className="mt-1 text-slate-600">{c.definition}</p>
                <p className="mt-1 text-xs text-slate-500">Examples: {c.examples}</p>
              </div>
            ))}
            <p className="text-xs text-slate-500 sm:col-span-2">
              The standardized WACS form uses five classes (Hazardous and Special listed separately); the policy groups hazardous waste under Special Waste.
            </p>
          </CardContent>
        </Card>
      </div>
      <div className="space-y-5">
        <Card>
          <CardContent>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/policy-infographic.jpg" alt="Waste Segregation and Management policy infographic attached to the policy" className="w-full rounded-lg" />
            <p className="mt-2 text-xs text-slate-500">Policy infographic for dissemination (attached to the policy document).</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Implementation and monitoring (IV)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-700">
            <p>The SWMPC Coordinator of each campus, with the Campus Administrative Officer, regularly monitors implementation and may craft a monitoring form or tool (IV.1). Use the Policy inspections tab.</p>
            <p>{POLICY_RECOGNITION}</p>
            <div>
              <p className="font-medium text-ink">Responsible for strict implementation (IV.3)</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-600">
                {POLICY_RESPONSIBLE.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Sanctions (III)</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-700">{POLICY_SANCTIONS}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Signatories</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {POLICY_HEADER.signatories.map((s) => (
              <div key={s.label}>
                <p className="text-xs text-slate-500">{s.label}</p>
                <p className="font-medium text-ink">{s.name}</p>
                <p className="text-xs text-slate-600">{s.title}</p>
              </div>
            ))}
            <p className="pt-1 text-xs text-slate-500">Source: {POLICY_HEADER.source}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ------------------------------ Inspections ------------------------------ */

function InspectionDialog({ record, onClose }: { record: PolicyInspection | null; onClose: () => void }) {
  const { settings, create, update } = useData();
  const { user } = useAuth();
  const { toast } = useFeedback();
  const [campus, setCampus] = useState(record?.campus ?? "");
  const [unit, setUnit] = useState(record?.unit ?? "");
  const [date, setDate] = useState(record?.inspectionDate ?? todayStr());
  const [inspector, setInspector] = useState(record?.inspector ?? user?.fullName ?? "");
  const [ratings, setRatings] = useState<Record<string, InspectionRating>>(record?.ratings ?? {});
  const [findings, setFindings] = useState(record?.findings ?? "");
  const [actions, setActions] = useState(record?.correctiveActions ?? "");
  const [followUp, setFollowUp] = useState(record?.followUpDate ?? "");
  const [recognize, setRecognize] = useState(record?.recommendForRecognition ?? false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const score = inspectionScore({ ratings });

  async function save() {
    const e: Record<string, string> = {};
    if (!campus) e.campus = "Campus is required.";
    if (!unit.trim()) e.unit = "Office / unit is required.";
    if (!date) e.date = "Date is required.";
    if (POLICY_CHECKLIST.some((c) => !ratings[c.key])) e.ratings = "Rate every item (use N/A where it does not apply).";
    if (score.nonCompliant.length && !findings.trim()) e.findings = "Describe the non-compliance findings.";
    if (recognize && score.nonCompliant.length) e.recognize = "Only units without non-compliant items can be recommended for recognition.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const rec = { campus, unit: unit.trim(), inspectionDate: date, inspector, ratings, findings, correctiveActions: actions, followUpDate: followUp, recommendForRecognition: recognize };
      if (record) await update("policy_inspections", record.id, rec, { audit: `Updated policy inspection — ${unit}` });
      else await create("policy_inspections", rec, { audit: `Recorded policy inspection — ${unit} (${score.compliant}/${score.applicable} compliant)` });
      toast.success("Inspection saved");
      onClose();
    } catch (err) {
      toast.error("Could not save", err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      size="xl"
      title={record ? "Edit policy inspection" : "New policy compliance inspection"}
      description="Monitoring tool for the Policy on Waste Management and Pollution Control (IV.1)."
      footer={
        <>
          <span className="mr-auto self-center text-sm text-slate-600">
            {score.compliant}/{score.applicable} applicable items compliant
          </span>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={busy}>
            Save inspection
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Campus" htmlFor="pi-campus" required error={errors.campus}>
            <Select id="pi-campus" value={campus} onChange={(e) => setCampus(e.target.value)}>
              <option value="">Choose…</option>
              {settings.campuses.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Office / unit inspected" htmlFor="pi-unit" required error={errors.unit}>
            <Input id="pi-unit" value={unit} onChange={(e) => setUnit(e.target.value)} />
          </Field>
          <Field label="Date" htmlFor="pi-date" required error={errors.date}>
            <Input id="pi-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Inspector" htmlFor="pi-inspector">
            <Input id="pi-inspector" value={inspector} onChange={(e) => setInspector(e.target.value)} />
          </Field>
        </div>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full min-w-[620px] text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2 text-left">Policy</th>
                <th className="px-3 py-2 text-left">Item</th>
                {(["Compliant", "Non-compliant", "N/A"] as const).map((r) => (
                  <th key={r} className="px-2 py-2 text-center">
                    {r}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {POLICY_CHECKLIST.map((c) => (
                <tr key={c.key} className={cn("border-t border-slate-100", ratings[c.key] === "Non-compliant" && "bg-red-50/60")}>
                  <td className="px-3 py-1.5 text-xs font-semibold text-brand-800">{c.code}</td>
                  <td className="px-3 py-1.5">{c.item}</td>
                  {(["Compliant", "Non-compliant", "N/A"] as const).map((r) => (
                    <td key={r} className="px-2 py-1.5 text-center">
                      <input
                        type="radio"
                        name={c.key}
                        aria-label={`${c.item}: ${r}`}
                        checked={ratings[c.key] === r}
                        onChange={() => setRatings((x) => ({ ...x, [c.key]: r }))}
                        className="size-4 accent-brand-700"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {errors.ratings ? <p className="text-xs text-red-600">{errors.ratings}</p> : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Findings" htmlFor="pi-findings" error={errors.findings}>
            <Textarea id="pi-findings" value={findings} onChange={(e) => setFindings(e.target.value)} />
          </Field>
          <Field label="Corrective actions / sanctions" htmlFor="pi-actions" hint="JD decision authority: impose sanctions on noncompliant units; initiate corrective measures.">
            <Textarea id="pi-actions" value={actions} onChange={(e) => setActions(e.target.value)} />
          </Field>
          <Field label="Follow-up date" htmlFor="pi-follow">
            <Input id="pi-follow" type="date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
          </Field>
          <Field label="Recognition (IV.2)" htmlFor="pi-rec" error={errors.recognize}>
            <label className="flex h-9 items-center gap-2 text-sm">
              <input id="pi-rec" type="checkbox" checked={recognize} onChange={(e) => setRecognize(e.target.checked)} className="size-4 accent-brand-700" />
              Recommend for a Certificate of Appreciation
            </label>
          </Field>
        </div>
      </div>
    </Dialog>
  );
}

export function InspectionsTab() {
  const { data, remove } = useData();
  const { can } = useAuth();
  const { confirm, toast } = useFeedback();
  const [dialog, setDialog] = useState<{ r: PolicyInspection | null } | null>(null);
  const [files, setFiles] = useState<PolicyInspection | null>(null);
  const [campus, setCampus] = useState("");
  const list = useMemo(() => data.policy_inspections.filter((i) => !campus || i.campus === campus), [data.policy_inspections, campus]);
  const t = useTable(list, {
    search: (i) => [i.unit, i.campus, i.inspector, i.findings],
    sorters: { date: (i) => i.inspectionDate, unit: (i) => i.unit, score: (i) => inspectionScore(i).ratio ?? -1 },
    initialSort: { key: "date", dir: "desc" },
  });
  const campuses = Array.from(new Set(data.policy_inspections.map((i) => i.campus)));
  const byItem = POLICY_CHECKLIST.map((c) => ({ c, n: list.filter((i) => i.ratings[c.key] === "Non-compliant").length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-slate-400" />
              <Input placeholder="Search inspections…" value={t.query} onChange={(e) => t.setQuery(e.target.value)} className="pl-8" aria-label="Search inspections" />
            </div>
            <Select value={campus} onChange={(e) => setCampus(e.target.value)} className="w-full sm:w-56" aria-label="Filter by campus">
              <option value="">All campuses</option>
              {campuses.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </div>
          {can("create") ? (
            <Button onClick={() => setDialog({ r: null })}>
              <Plus /> New inspection
            </Button>
          ) : null}
        </CardHeader>
        {t.filtered.length === 0 ? (
          <EmptyState title="No inspections recorded" description="Monitor offices and units against the Policy on Waste Management and Pollution Control." />
        ) : (
          <TableWrap>
            <Table>
              <THead>
                <TR>
                  <SortTH label="Date" sortKey="date" sort={t.sort} onSort={t.onSort} />
                  <SortTH label="Office / unit" sortKey="unit" sort={t.sort} onSort={t.onSort} />
                  <SortTH label="Compliance" sortKey="score" sort={t.sort} onSort={t.onSort} />
                  <TH>Non-compliant items</TH>
                  <TH>Follow-up</TH>
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <TBody>
                {t.rows.map((i) => {
                  const s = inspectionScore(i);
                  return (
                    <TR key={i.id}>
                      <TD className="whitespace-nowrap">{formatDate(i.inspectionDate)}</TD>
                      <TD>
                        <span className="font-medium text-ink">{i.unit}</span> <SampleBadge show={!!i.isSample} />
                        <p className="text-xs text-slate-500">
                          {i.campus} · {i.inspector}
                        </p>
                      </TD>
                      <TD className="w-40">
                        <div className="flex items-center gap-2">
                          <Progress value={s.ratio ?? 0} tone={s.nonCompliant.length ? "warning" : "success"} className="w-16" />
                          <span className="text-xs tabular">
                            {s.compliant}/{s.applicable}
                          </span>
                        </div>
                        {i.recommendForRecognition ? (
                          <Badge variant="gold" className="mt-1">
                            <Award className="size-3" /> Recognition
                          </Badge>
                        ) : null}
                      </TD>
                      <TD className="max-w-72 text-xs">
                        {s.nonCompliant.length
                          ? s.nonCompliant.map((k) => POLICY_CHECKLIST.find((c) => c.key === k)).map((c) => (c ? `${c.code} ${c.item}` : "")).join("; ")
                          : "None"}
                      </TD>
                      <TD className="whitespace-nowrap">{formatDate(i.followUpDate)}</TD>
                      <TD className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button size="iconSm" variant="ghost" onClick={() => setFiles(i)} aria-label={`Files for inspection of ${i.unit}`} title="Photos / reports">
                            <Paperclip />
                          </Button>
                          {can("edit") ? (
                            <Button size="iconSm" variant="ghost" onClick={() => setDialog({ r: i })} aria-label={`Edit inspection of ${i.unit}`}>
                              <Pencil />
                            </Button>
                          ) : null}
                          {can("delete") ? (
                            <Button
                              size="iconSm"
                              variant="ghost"
                              className="hover:text-red-600"
                              aria-label={`Delete inspection of ${i.unit}`}
                              onClick={async () => {
                                if (await confirm({ title: "Delete inspection?", description: i.unit, destructive: true, confirmLabel: "Delete" })) {
                                  await remove("policy_inspections", i.id, { audit: `Deleted policy inspection — ${i.unit}` });
                                  toast.success("Inspection deleted");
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
      {byItem.length ? (
        <Card>
          <CardHeader>
            <CardTitle>Most frequent non-compliance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 text-sm">
            {byItem.map(({ c, n }) => (
              <div key={c.key} className="flex items-center justify-between gap-3">
                <span>
                  <span className="mr-2 text-xs font-semibold text-brand-800">{c.code}</span>
                  {c.item}
                </span>
                <Badge variant="danger">{n}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
      {dialog ? <InspectionDialog record={dialog.r} onClose={() => setDialog(null)} /> : null}
      {files ? <FilesDialog linkedType="policy_inspection" linkedId={files.id} title={`Files — inspection of ${files.unit}`} category="Policy Monitoring / Inspection Report" campus={files.campus} onClose={() => setFiles(null)} /> : null}
    </div>
  );
}

/* ------------------------------ Event waste plans ------------------------------ */

const EVENT_KEYS = ["eventName", "organizer", "campus", "eventDate", "venue", "committee", "segregation", "collectionDisposal", "cleanup", "remarks"];

export function EventPlansTab() {
  const { data, settings, create, update, remove } = useData();
  const { can, user } = useAuth();
  const { confirm, toast } = useFeedback();
  const [dialog, setDialog] = useState<{ r: EventWastePlan | null } | null>(null);
  const [files, setFiles] = useState<EventWastePlan | null>(null);
  const t = useTable(data.event_waste_plans, {
    search: (e) => [e.eventName, e.organizer, e.campus, e.venue],
    sorters: { date: (e) => e.eventDate, name: (e) => e.eventName },
    initialSort: { key: "date", dir: "desc" },
  });
  const fields: FieldDef[] = [
    { key: "eventName", label: "Activity / event", type: "text", required: true, wide: true },
    { key: "organizer", label: "Organizer", type: "text", required: true },
    { key: "campus", label: "Campus", type: "select", required: true, options: settings.campuses },
    { key: "eventDate", label: "Date of activity", type: "date", required: true },
    { key: "venue", label: "Venue", type: "text" },
    { key: "committee", label: "Waste Management Committee (members)", type: "textarea", required: true, wide: true },
    { key: "segregation", label: "Procedure for waste segregation", type: "textarea", required: true, wide: true },
    { key: "collectionDisposal", label: "Procedure for collection and disposal", type: "textarea", required: true, wide: true },
    { key: "cleanup", label: "Post-event clean-up", type: "textarea", required: true, wide: true },
    { key: "remarks", label: "Remarks", type: "textarea", wide: true },
  ];
  const setStatus = async (e: EventWastePlan, status: EventPlanStatus) => {
    await update("event_waste_plans", e.id, { status, reviewedBy: user?.fullName ?? "", reviewedDate: todayStr() }, { audit: `Event waste plan "${e.eventName}" → ${status}` });
    toast.success(`Plan ${status.toLowerCase()}`);
  };
  const statusVariant = (s: EventPlanStatus) => (s === "Approved" ? "success" : s === "Noted" ? "brand" : s === "Returned for revision" ? "danger" : "warning");

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Event Waste Management Plans (Policy II.4)</CardTitle>
          <CardDescription>Reviewed, approved or duly noted by the Campus SWMPC Coordinator before the activity.</CardDescription>
        </div>
        <div className="flex gap-2">
          <div className="relative w-56">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-slate-400" />
            <Input placeholder="Search plans…" value={t.query} onChange={(e) => t.setQuery(e.target.value)} className="pl-8" aria-label="Search event plans" />
          </div>
          {can("create") ? (
            <Button onClick={() => setDialog({ r: null })}>
              <Plus /> New plan
            </Button>
          ) : null}
        </div>
      </CardHeader>
      {t.filtered.length === 0 ? (
        <EmptyState title="No event waste management plans" />
      ) : (
        <TableWrap>
          <Table>
            <THead>
              <TR>
                <SortTH label="Date" sortKey="date" sort={t.sort} onSort={t.onSort} />
                <SortTH label="Activity" sortKey="name" sort={t.sort} onSort={t.onSort} />
                <TH>Status</TH>
                <TH>Clean-up</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {t.rows.map((e) => (
                <TR key={e.id}>
                  <TD className="whitespace-nowrap">{formatDate(e.eventDate)}</TD>
                  <TD>
                    <span className="font-medium text-ink">{e.eventName}</span> <SampleBadge show={!!e.isSample} />
                    <p className="text-xs text-slate-500">
                      {e.organizer} · {e.campus}
                      {e.venue ? ` · ${e.venue}` : ""}
                    </p>
                  </TD>
                  <TD>
                    <Badge variant={statusVariant(e.status)}>{e.status}</Badge>
                    {e.reviewedBy ? (
                      <p className="mt-0.5 text-xs text-slate-500">
                        {e.reviewedBy}, {formatDate(e.reviewedDate)}
                      </p>
                    ) : null}
                  </TD>
                  <TD>
                    {can("edit") ? (
                      <label className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={e.postEventCleanupDone}
                          aria-label={`Post-event clean-up done for ${e.eventName}`}
                          onChange={async (ev) => {
                            await update("event_waste_plans", e.id, { postEventCleanupDone: ev.target.checked }, { audit: `Clean-up ${ev.target.checked ? "confirmed" : "unchecked"} — ${e.eventName}` });
                          }}
                          className="size-4 accent-brand-700"
                        />
                        Done
                      </label>
                    ) : e.postEventCleanupDone ? (
                      "Done"
                    ) : (
                      "Pending"
                    )}
                  </TD>
                  <TD className="text-right">
                    <div className="flex flex-wrap justify-end gap-1">
                      {can("edit") && e.status !== "Approved" ? (
                        <>
                          <Button size="sm" variant="ghost" onClick={() => setStatus(e, "Approved")} aria-label={`Approve ${e.eventName}`}>
                            <CheckCircle2 /> Approve
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setStatus(e, "Noted")} aria-label={`Note ${e.eventName}`}>
                            Note
                          </Button>
                          <Button size="iconSm" variant="ghost" onClick={() => setStatus(e, "Returned for revision")} aria-label={`Return ${e.eventName}`} title="Return for revision">
                            <XCircle />
                          </Button>
                        </>
                      ) : null}
                      <Button size="iconSm" variant="ghost" onClick={() => setFiles(e)} aria-label={`Files for ${e.eventName}`} title="Plan document / photos">
                        <Paperclip />
                      </Button>
                      {can("edit") ? (
                        <Button size="iconSm" variant="ghost" onClick={() => setDialog({ r: e })} aria-label={`Edit ${e.eventName}`}>
                          <Pencil />
                        </Button>
                      ) : null}
                      {can("delete") ? (
                        <Button
                          size="iconSm"
                          variant="ghost"
                          className="hover:text-red-600"
                          aria-label={`Delete ${e.eventName}`}
                          onClick={async () => {
                            if (await confirm({ title: "Delete event plan?", description: e.eventName, destructive: true, confirmLabel: "Delete" })) {
                              await remove("event_waste_plans", e.id, { audit: `Deleted event waste plan "${e.eventName}"` });
                              toast.success("Plan deleted");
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
          size="lg"
          onClose={() => setDialog(null)}
          title={dialog.r ? "Edit event waste management plan" : "New event waste management plan"}
          fields={fields}
          initial={dialog.r ? toStringValues(dialog.r, EVENT_KEYS) : Object.fromEntries(EVENT_KEYS.map((k) => [k, ""]))}
          onSubmit={async (v) => {
            if (dialog.r) await update("event_waste_plans", dialog.r.id, v, { audit: `Updated event waste plan "${v.eventName}"` });
            else
              await create(
                "event_waste_plans",
                formRecord<Omit<EventWastePlan, "id" | "createdAt" | "updatedAt">>(v, { status: "Submitted", reviewedBy: "", reviewedDate: "", postEventCleanupDone: false }),
                { audit: `Submitted event waste plan "${v.eventName}"` },
              );
            toast.success("Plan saved");
          }}
        />
      ) : null}
      {files ? <FilesDialog linkedType="event_waste_plan" linkedId={files.id} title={`Files — ${files.eventName}`} category="Event Waste Management Plan" campus={files.campus} onClose={() => setFiles(null)} /> : null}
    </Card>
  );
}

