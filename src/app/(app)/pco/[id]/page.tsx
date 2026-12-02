"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Award, GraduationCap, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { LinkedDocuments } from "@/components/shared/documents";
import { formRecord, RecordFormDialog, toStringValues, type FieldDef } from "@/components/shared/record-form";
import { Badge, SampleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFeedback } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/input";
import { EmptyState, Progress } from "@/components/ui/misc";
import { Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { useAuth } from "@/lib/auth/auth-provider";
import { useData } from "@/lib/data/data-provider";
import { JD_BASIC_QUALIFICATIONS, JD_COMPETENCIES, JD_COMPETENCY_LEGEND, JD_COMPETENCY_REQUIREMENTS } from "@/lib/reference/pco-jd";
import { accreditationInfo, complianceStatus } from "@/lib/reports";
import type { PcoOfficer, PcoTraining } from "@/lib/types";
import { formatDate, todayStr } from "@/lib/utils";
import { ComplianceDialog, OfficerDialog } from "@/components/pco/pco-dialogs";

export default function OfficerPage() {
  const { id } = useParams<{ id: string }>();
  const { data } = useData();
  const officer = data.pco_officers.find((o) => o.id === id);
  if (!officer)
    return (
      <EmptyState
        title="Officer not found"
        description="The profile may have been deleted."
        action={
          <Link href="/pco?tab=officers" className="text-sm font-medium text-brand-700 hover:underline">
            Back to officers
          </Link>
        }
      />
    );
  return <OfficerView officer={officer} />;
}

function OfficerView({ officer }: { officer: PcoOfficer }) {
  const { data } = useData();
  const { can } = useAuth();
  const [editing, setEditing] = useState(false);
  const [newCompliance, setNewCompliance] = useState(false);
  const a = accreditationInfo(officer.accreditationDate);
  const records = data.compliance_records.filter((r) => r.officerId === officer.id).sort((x, y) => (y.dueDate || "").localeCompare(x.dueDate || ""));

  return (
    <div>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {officer.fullName} <SampleBadge show={!!officer.isSample} />
          </span>
        }
        description={`${officer.designation} · ${officer.campus}`}
        breadcrumbs={[{ label: "Pollution Control Officer", href: "/pco?tab=officers" }, { label: officer.fullName }]}
        actions={
          <>
            <Link href="/pco?tab=officers" className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium hover:bg-slate-50">
              <ArrowLeft className="size-4" /> Back
            </Link>
            {can("edit") ? (
              <Button onClick={() => setEditing(true)}>
                <Pencil /> Edit profile
              </Button>
            ) : null}
          </>
        }
      />
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <Badge variant={officer.status === "Active" ? "success" : "neutral"}>{officer.status}</Badge>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                {[
                  ["Campus", officer.campus],
                  ["Campus category (JD)", officer.campusCategory ? `Category ${officer.campusCategory}` : "Not set"],
                  ["Employment status", officer.employmentStatus || "—"],
                  ["Date designated", formatDate(officer.designationDate)],
                  ["Managing Head", officer.managingHead || "—"],
                  ["Reports to", "Campus Administrative Officer (Managing Head) and Head of WMPC"],
                  ["Email", officer.email || "—"],
                  ["Phone", officer.phone || "—"],
                  ["Remarks", officer.remarks || "—"],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{k}</dt>
                    <dd className="mt-0.5 text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
          <QualificationsCard officer={officer} />
          <CompetencyCard officer={officer} />
          <TrainingsCard officer={officer} />
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Compliance records</CardTitle>
                <CardDescription>Submissions prepared by this officer</CardDescription>
              </div>
              {can("create") ? (
                <Button size="sm" variant="secondary" onClick={() => setNewCompliance(true)}>
                  <Plus /> New record
                </Button>
              ) : null}
            </CardHeader>
            {records.length === 0 ? (
              <CardContent className="text-sm text-slate-500">No compliance records yet.</CardContent>
            ) : (
              <TableWrap>
                <Table>
                  <THead>
                    <TR>
                      <TH>Title</TH>
                      <TH>Type</TH>
                      <TH>Due</TH>
                      <TH>Status</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {records.map((r) => {
                      const st = complianceStatus(r);
                      return (
                        <TR key={r.id}>
                          <TD className="font-medium text-ink">{r.title}</TD>
                          <TD>{r.recordType}</TD>
                          <TD>{formatDate(r.dueDate)}</TD>
                          <TD>
                            <Badge variant={st === "Submitted" ? "success" : st === "Overdue" ? "danger" : st === "Due soon" ? "warning" : "neutral"}>{st}</Badge>
                          </TD>
                        </TR>
                      );
                    })}
                  </TBody>
                </Table>
              </TableWrap>
            )}
          </Card>
        </div>
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="size-4 text-gold-600" /> Accreditation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Status</span>
                <Badge variant={a.status === "Valid" ? "success" : a.status === "Renewal due soon" ? "warning" : a.status === "Renewal overdue" ? "danger" : "neutral"}>{a.status}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Accreditation no.</span>
                <span className="font-medium">{officer.accreditationNo || "—"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Accredited on</span>
                <span>{formatDate(officer.accreditationDate)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Renewal due (3 years)</span>
                <span className="font-medium">{formatDate(a.renewal)}</span>
              </div>
              {a.days !== null ? <p className="text-xs text-slate-500">{a.days >= 0 ? `${a.days} days remaining` : `${-a.days} days overdue`}</p> : null}
              <div className="border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">40-hour Basic PCO Training</span>
                  {officer.basicTrainingDate ? <Badge variant="success">Completed</Badge> : <Badge variant="warning">Not recorded</Badge>}
                </div>
                {officer.basicTrainingDate ? (
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDate(officer.basicTrainingDate)} · {officer.basicTrainingProvider || "provider not recorded"}
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <LinkedDocuments linkedType="pco_officer" linkedId={officer.id} defaultCategory="PCO Accreditation" campus={officer.campus} title="Certificates & documents" />
            </CardContent>
          </Card>
        </div>
      </div>
      {editing ? <OfficerDialog officer={officer} onClose={() => setEditing(false)} /> : null}
      {newCompliance ? <ComplianceDialog record={null} presetOfficerId={officer.id} onClose={() => setNewCompliance(false)} /> : null}
    </div>
  );
}

function QualificationsCard({ officer }: { officer: PcoOfficer }) {
  const { update } = useData();
  const { can } = useAuth();
  const { toast } = useFeedback();
  const [q, setQ] = useState<Record<string, boolean>>(officer.qualifications ?? {});
  const [dirty, setDirty] = useState(false);
  const toggle = (k: string) => {
    if (!can("edit")) return;
    setQ((x) => ({ ...x, [k]: !x[k] }));
    setDirty(true);
  };
  const basicMet = JD_BASIC_QUALIFICATIONS.every((b) => q[b.key]);
  const cat = officer.campusCategory;
  const compMet = cat ? JD_COMPETENCY_REQUIREMENTS[cat].some((_, i) => q[`comp_${cat}_${i}`]) : false;
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Minimum qualifications checklist</CardTitle>
          <CardDescription>From the JD. Basic qualifications are all required; any one competency requirement for the campus category is sufficient.</CardDescription>
        </div>
        <Badge variant={basicMet && compMet ? "success" : "warning"}>{basicMet && compMet ? "Requirements met" : "Incomplete"}</Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Basic qualifications</p>
          {JD_BASIC_QUALIFICATIONS.map((b) => (
            <label key={b.key} className="flex cursor-pointer items-start gap-2 py-1 text-sm">
              <input type="checkbox" checked={!!q[b.key]} onChange={() => toggle(b.key)} disabled={!can("edit")} className="mt-0.5 size-4 accent-brand-700" />
              <span>{b.text}</span>
            </label>
          ))}
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Competency requirements {cat ? `— Category ${cat}` : "(set the campus category in the profile)"}
          </p>
          {cat ? (
            JD_COMPETENCY_REQUIREMENTS[cat].map((t, i) => (
              <label key={t} className="flex cursor-pointer items-start gap-2 py-1 text-sm">
                <input type="checkbox" checked={!!q[`comp_${cat}_${i}`]} onChange={() => toggle(`comp_${cat}_${i}`)} disabled={!can("edit")} className="mt-0.5 size-4 accent-brand-700" />
                <span>{t}</span>
              </label>
            ))
          ) : (
            <p className="text-sm text-slate-500">The JD defines different requirements for Category A and Category B campuses.</p>
          )}
        </div>
        {can("edit") ? (
          <div className="flex justify-end">
            <Button
              size="sm"
              disabled={!dirty}
              onClick={async () => {
                await update("pco_officers", officer.id, { qualifications: q }, { audit: `Updated qualifications checklist of ${officer.fullName}` });
                setDirty(false);
                toast.success("Checklist saved");
              }}
            >
              <Save /> Save checklist
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function CompetencyCard({ officer }: { officer: PcoOfficer }) {
  const { update } = useData();
  const { can } = useAuth();
  const { toast } = useFeedback();
  const [r, setR] = useState<Record<string, number>>(officer.competencyRatings ?? {});
  const [date, setDate] = useState(officer.competencyAssessedOn || todayStr());
  const [dirty, setDirty] = useState(false);
  const rated = JD_COMPETENCIES.filter((c) => r[c.key]);
  const meeting = rated.filter((c) => r[c.key] >= c.desired).length;
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Competency assessment</CardTitle>
          <CardDescription>Rate 1–5 against the JD desired level (4). Legend: 4 = {JD_COMPETENCY_LEGEND[4]}</CardDescription>
        </div>
        <div className="w-40 text-right text-xs text-slate-500">
          {meeting}/{JD_COMPETENCIES.length} at desired level
          <Progress value={meeting / JD_COMPETENCIES.length} tone="success" className="mt-1" />
        </div>
      </CardHeader>
      <TableWrap>
        <Table>
          <THead>
            <TR>
              <TH>Competency</TH>
              <TH className="text-center">Desired</TH>
              <TH className="text-center">Rating</TH>
              <TH>Gap</TH>
            </TR>
          </THead>
          <TBody>
            {JD_COMPETENCIES.map((c) => {
              const v = r[c.key];
              return (
                <TR key={c.key}>
                  <TD>
                    <p className="text-xs text-slate-500">{c.group}</p>
                    <p>{c.label}</p>
                  </TD>
                  <TD className="text-center">{c.desired}</TD>
                  <TD className="text-center">
                    <Select
                      aria-label={`Rating for ${c.label}`}
                      value={v ? String(v) : ""}
                      disabled={!can("edit")}
                      className="mx-auto h-8 w-20"
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        setR((x) => {
                          const next = { ...x };
                          if (n) next[c.key] = n;
                          else delete next[c.key];
                          return next;
                        });
                        setDirty(true);
                      }}
                    >
                      <option value="">—</option>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </Select>
                  </TD>
                  <TD>{v ? v >= c.desired ? <Badge variant="success">Meets</Badge> : <Badge variant="warning">−{c.desired - v}</Badge> : <span className="text-xs text-slate-400">Not rated</span>}</TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      </TableWrap>
      {can("edit") ? (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 px-5 py-3">
          <label htmlFor="assessed-on" className="text-sm text-slate-600">
            Assessed on
          </label>
          <Input
            id="assessed-on"
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setDirty(true);
            }}
            className="w-44"
          />
          <Button
            size="sm"
            disabled={!dirty}
            onClick={async () => {
              await update("pco_officers", officer.id, { competencyRatings: r, competencyAssessedOn: date }, { audit: `Saved competency assessment of ${officer.fullName}` });
              setDirty(false);
              toast.success("Assessment saved");
            }}
          >
            <Save /> Save assessment
          </Button>
        </div>
      ) : null}
    </Card>
  );
}

const TRAINING_TYPES: PcoTraining["trainingType"][] = ["40-hour Basic PCO Training", "8-hour Managing Head Training", "PCO Refresher / Update", "Conference / Seminar", "Other"];

function TrainingsCard({ officer }: { officer: PcoOfficer }) {
  const { data, create, update, remove } = useData();
  const { can } = useAuth();
  const { toast, confirm } = useFeedback();
  const [dialog, setDialog] = useState<{ t: PcoTraining | null } | null>(null);
  const list = data.pco_trainings.filter((t) => t.officerId === officer.id).sort((a, b) => (b.dateCompleted || "").localeCompare(a.dateCompleted || ""));
  const fields: FieldDef[] = [
    { key: "trainingType", label: "Type", type: "select", required: true, options: TRAINING_TYPES },
    { key: "title", label: "Title", type: "text", required: true },
    { key: "provider", label: "Provider", type: "text", wide: true },
    { key: "dateCompleted", label: "Date completed", type: "date", required: true },
    { key: "hours", label: "Hours", type: "number", min: 0 },
    { key: "certificateNo", label: "Certificate no.", type: "text" },
    { key: "remarks", label: "Remarks", type: "textarea", wide: true },
  ];
  const keys = fields.map((f) => f.key);
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="size-4 text-brand-600" /> Trainings and conferences
          </CardTitle>
          <CardDescription>Mandatory 40-hour Basic PCO Training; regular PCO trainings and conferences (JD).</CardDescription>
        </div>
        {can("create") ? (
          <Button size="sm" variant="secondary" onClick={() => setDialog({ t: null })}>
            <Plus /> Add training
          </Button>
        ) : null}
      </CardHeader>
      {list.length === 0 ? (
        <CardContent className="text-sm text-slate-500">No trainings recorded.</CardContent>
      ) : (
        <TableWrap>
          <Table>
            <THead>
              <TR>
                <TH>Training</TH>
                <TH>Date</TH>
                <TH>Hours</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {list.map((t) => (
                <TR key={t.id}>
                  <TD>
                    <span className="font-medium text-ink">{t.title}</span> <SampleBadge show={!!t.isSample} />
                    <p className="text-xs text-slate-500">
                      {t.trainingType}
                      {t.provider ? ` · ${t.provider}` : ""}
                    </p>
                  </TD>
                  <TD>{formatDate(t.dateCompleted)}</TD>
                  <TD>{t.hours ?? "—"}</TD>
                  <TD className="text-right">
                    <div className="flex justify-end gap-1">
                      {can("edit") ? (
                        <Button size="iconSm" variant="ghost" onClick={() => setDialog({ t })} aria-label={`Edit ${t.title}`}>
                          <Pencil />
                        </Button>
                      ) : null}
                      {can("delete") ? (
                        <Button
                          size="iconSm"
                          variant="ghost"
                          className="hover:text-red-600"
                          aria-label={`Delete ${t.title}`}
                          onClick={async () => {
                            if (await confirm({ title: "Delete training record?", description: t.title, destructive: true, confirmLabel: "Delete" })) {
                              await remove("pco_trainings", t.id, { audit: `Deleted training "${t.title}"` });
                              toast.success("Training deleted");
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
      {dialog ? (
        <RecordFormDialog
          open
          size="md"
          onClose={() => setDialog(null)}
          title={dialog.t ? "Edit training" : "Add training"}
          fields={fields}
          initial={dialog.t ? toStringValues(dialog.t, keys) : { ...Object.fromEntries(keys.map((k) => [k, ""])), trainingType: "40-hour Basic PCO Training", title: "Basic Pollution Control Officers Training (40 hours)", hours: "40" }}
          onSubmit={async (v) => {
            const patch = formRecord<Omit<PcoTraining, "id" | "createdAt" | "updatedAt">>(v, { officerId: officer.id, trainingType: v.trainingType as PcoTraining["trainingType"], hours: v.hours ? Number(v.hours) : null });
            if (dialog.t) await update("pco_trainings", dialog.t.id, patch, { audit: `Updated training "${v.title}"` });
            else await create("pco_trainings", patch, { audit: `Added training "${v.title}" for ${officer.fullName}` });
            if (v.trainingType === "40-hour Basic PCO Training" && !officer.basicTrainingDate) {
              await update("pco_officers", officer.id, { basicTrainingDate: v.dateCompleted, basicTrainingProvider: v.provider }, { audit: false });
            }
            toast.success("Training saved");
          }}
        />
      ) : null}
    </Card>
  );
}
