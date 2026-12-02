"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CalendarPlus, Pencil, Plus, Trash2 } from "lucide-react";
import { MonitoringTable } from "@/components/compliance/monitoring-table";
import { MonitoringDialog, PermitDialog } from "@/components/compliance/permit-dialogs";
import { PageHeader } from "@/components/layout/page-header";
import { LinkedDocuments } from "@/components/shared/documents";
import { Badge, SampleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFeedback } from "@/components/ui/feedback";
import { Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/misc";
import { Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { useAuth } from "@/lib/auth/auth-provider";
import { permitStatus, permitStatusVariant, smrDeadlines } from "@/lib/compliance";
import { useData } from "@/lib/data/data-provider";
import { PERMIT_TYPES } from "@/lib/reference/permits";
import { complianceStatus } from "@/lib/reports";
import type { ComplianceRecord, EnvPermit, MonitoringResult } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export default function PermitPage() {
  const { id } = useParams<{ id: string }>();
  const { data } = useData();
  const permit = data.env_permits.find((p) => p.id === id);
  if (!permit)
    return (
      <EmptyState
        title="Permit not found"
        action={
          <Link href="/compliance" className="text-sm font-medium text-brand-700 hover:underline">
            Back to Environmental Compliance
          </Link>
        }
      />
    );
  return <PermitView permit={permit} />;
}

function PermitView({ permit }: { permit: EnvPermit }) {
  const { data, createMany, remove } = useData();
  const { can } = useAuth();
  const { toast, confirm } = useFeedback();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [mon, setMon] = useState<{ r: MonitoringResult | null } | null>(null);
  const thisYear = new Date().getFullYear();
  const [smrYear, setSmrYear] = useState(thisYear);
  const st = permitStatus(permit);
  const duty = PERMIT_TYPES.find((t) => t.type === permit.permitType)?.duty ?? 4;
  const smrTitle = (q: number, y: number) => `SMR — Q${q} ${y} — ${permit.permitNo}`;
  const smrRecords = data.compliance_records.filter((r) => r.title.endsWith(`— ${permit.permitNo}`)).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const results = data.monitoring_results.filter((r) => r.permitId === permit.id);

  async function generateSmr() {
    const existing = new Set(data.compliance_records.map((r) => r.title));
    const rows = smrDeadlines(smrYear)
      .filter((d) => !existing.has(smrTitle(d.quarter, smrYear)))
      .map(
        (d): Omit<ComplianceRecord, "id" | "createdAt" | "updatedAt"> => ({
          officerId: "",
          campus: permit.campus,
          recordType: "Self-Monitoring Report (SMR)",
          dutyNo: permit.permitType.startsWith("Wastewater") ? 9 : 8,
          title: smrTitle(d.quarter, smrYear),
          periodCovered: d.coverage,
          dueDate: d.due,
          submittedDate: "",
          submittedTo: "EMB Region 1",
          status: "Pending",
          remarks: `Schedule from ${permit.permitType} ${permit.permitNo}: submission ${d.submission}.`,
        }),
      );
    if (!rows.length) return toast.info("Already scheduled", `SMR records for ${smrYear} already exist for this permit.`);
    await createMany("compliance_records", rows, { audit: `Scheduled ${rows.length} SMR submission(s) for ${permit.permitNo} (${smrYear})` });
    toast.success("SMR schedule created", `${rows.length} compliance record(s) with due dates. Track them under Pollution Control Officer → Compliance records.`);
  }

  return (
    <div>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {permit.permitNo} <SampleBadge show={!!permit.isSample} />
          </span>
        }
        description={permit.permitType}
        breadcrumbs={[{ label: "Environmental Compliance", href: "/compliance" }, { label: permit.permitNo }]}
        actions={
          <>
            <Link href="/compliance" className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium hover:bg-slate-50">
              <ArrowLeft className="size-4" /> Register
            </Link>
            {can("edit") ? (
              <Button variant="outline" onClick={() => setEditing(true)}>
                <Pencil /> Edit
              </Button>
            ) : null}
            {can("delete") ? (
              <Button
                variant="ghost"
                className="text-red-600 hover:bg-red-50"
                onClick={async () => {
                  if (await confirm({ title: "Delete this permit record?", description: `${permit.permitNo} and its monitoring results will be deleted. Attached files stay in Document Management.`, destructive: true, confirmLabel: "Delete" })) {
                    await remove("env_permits", permit.id, { audit: `Deleted permit ${permit.permitNo}` });
                    toast.success("Permit deleted");
                    router.push("/compliance");
                  }
                }}
              >
                <Trash2 /> Delete
              </Button>
            ) : null}
          </>
        }
      />
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
              <Badge variant={permitStatusVariant(st.status)}>{st.status}</Badge>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                {[
                  ["Establishment", permit.establishment],
                  ["Campus", permit.campus],
                  ["Facility address", permit.facilityAddress],
                  ["Issuing office", permit.issuingOffice],
                  ["Legal basis", permit.legalBasis],
                  ["Application type", permit.applicationType || "—"],
                  ["Date issued", formatDate(permit.dateIssued)],
                  ["Expiry", permit.expiryDate ? `${formatDate(permit.expiryDate)}${st.days !== null ? ` (${st.days >= 0 ? `${st.days} days left` : `${-st.days} days ago`})` : ""}` : "No expiry stated on the document"],
                  ...(permit.dischargeLimit ? [["Discharge flow limit", permit.dischargeLimit]] : []),
                  ...(permit.receivingBody ? [["Receiving body of water", permit.receivingBody]] : []),
                  ...(permit.signatory ? [["Signatory", permit.signatory]] : []),
                  ["Related JD duty", `Duty ${duty}`],
                  ["Remarks", permit.remarks || "—"],
                  ["Source", permit.source],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{k}</dt>
                    <dd className="mt-0.5 text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Terms and conditions</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
                {permit.conditions.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ol>
            </CardContent>
          </Card>

          {permit.wasteClasses.length ? (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Registered hazardous waste types</CardTitle>
                  <CardDescription>Use these waste numbers on manifests and in the HW Management System (JD duty 6; Policy II.8).</CardDescription>
                </div>
              </CardHeader>
              <TableWrap>
                <Table>
                  <THead>
                    <TR>
                      <TH>Waste class</TH>
                      <TH>Waste number</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {permit.wasteClasses.map((w) => (
                      <TR key={w.wasteNumber + w.wasteClass}>
                        <TD>{w.wasteClass}</TD>
                        <TD className="font-mono font-semibold">{w.wasteNumber}</TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </TableWrap>
            </Card>
          ) : null}

          {permit.equipment.length ? (
            <Card>
              <CardHeader>
                <CardTitle>Annex — Air pollution source installations</CardTitle>
              </CardHeader>
              <TableWrap>
                <Table>
                  <THead>
                    <TR>
                      {["ID", "APSI", "Capacity", "Brand", "Fuel", "APCD"].map((h) => (
                        <TH key={h}>{h}</TH>
                      ))}
                    </TR>
                  </THead>
                  <TBody>
                    {permit.equipment.map((e) => (
                      <TR key={e.id + e.apsi}>
                        <TD>{e.id}</TD>
                        <TD>{e.apsi}</TD>
                        <TD>{e.capacity}</TD>
                        <TD>{e.brand}</TD>
                        <TD>{e.fuel}</TD>
                        <TD>{e.apcd}</TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </TableWrap>
            </Card>
          ) : null}

          {permit.effluentLimits.length ? (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Effluent standards and monitoring results</CardTitle>
                  <CardDescription>
                    {permit.effluentLimits.map((l) => `${l.parameter} ${l.standard}`).join(" · ")}
                  </CardDescription>
                </div>
                {can("create") ? (
                  <Button size="sm" variant="secondary" onClick={() => setMon({ r: null })}>
                    <Plus /> Record results
                  </Button>
                ) : null}
              </CardHeader>
              <MonitoringTable results={results} onEdit={(r) => setMon({ r })} />
            </Card>
          ) : null}

          {permit.fees.length ? (
            <Card>
              <CardHeader>
                <CardTitle>Fees paid</CardTitle>
              </CardHeader>
              <TableWrap>
                <Table>
                  <THead>
                    <TR>
                      <TH>Item</TH>
                      <TH>Amount</TH>
                      <TH>O.R. No.</TH>
                      <TH>Date</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {permit.fees.map((f) => (
                      <TR key={f.item + f.orNo}>
                        <TD>{f.item}</TD>
                        <TD>{f.amount}</TD>
                        <TD className="font-mono text-xs">{f.orNo}</TD>
                        <TD>{formatDate(f.date)}</TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </TableWrap>
            </Card>
          ) : null}
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Self-Monitoring Report schedule</CardTitle>
                <CardDescription>
                  {permit.smrQuarterly
                    ? "Quarterly, submitted 1–15 of April, July, October and January (as printed on the permit)."
                    : permit.permitType.startsWith("Hazardous")
                      ? "Within 15 days after the end of every reporting period. The certificate does not state the period; quarterly is assumed below — confirm with EMB."
                      : "No SMR schedule is printed on this document."}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <ul className="space-y-1 text-sm">
                {smrDeadlines(smrYear).map((d) => {
                  const rec = smrRecords.find((r) => r.title === smrTitle(d.quarter, smrYear));
                  const s = rec ? complianceStatus(rec) : null;
                  return (
                    <li key={d.quarter} className="flex items-center justify-between gap-2">
                      <span>
                        Q{d.quarter} <span className="text-slate-500">({d.coverage})</span>
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="tabular">{formatDate(d.due)}</span>
                        {s ? <Badge variant={s === "Submitted" ? "success" : s === "Overdue" ? "danger" : s === "Due soon" ? "warning" : "neutral"}>{s}</Badge> : null}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {can("create") && (permit.smrQuarterly || permit.permitType.startsWith("Hazardous")) ? (
                <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
                  <Select value={String(smrYear)} onChange={(e) => setSmrYear(Number(e.target.value))} className="w-28" aria-label="Coverage year">
                    {[thisYear - 1, thisYear, thisYear + 1, thisYear + 2].map((y) => (
                      <option key={y}>{y}</option>
                    ))}
                  </Select>
                  <Button size="sm" onClick={generateSmr}>
                    <CalendarPlus /> Create SMR records
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <LinkedDocuments
                linkedType="env_permit"
                linkedId={permit.id}
                campus={permit.campus}
                title="Scanned permit & attachments"
                defaultCategory={
                  permit.permitType.startsWith("Hazardous")
                    ? "Hazardous Waste Generator Registration"
                    : permit.permitType.startsWith("Permit to Operate")
                      ? "Permit to Operate (Air)"
                      : permit.permitType.startsWith("Wastewater")
                        ? "Wastewater Discharge Permit"
                        : "Permit / Registration"
                }
              />
            </CardContent>
          </Card>
        </div>
      </div>
      {editing ? <PermitDialog permit={permit} onClose={() => setEditing(false)} /> : null}
      {mon ? <MonitoringDialog record={mon.r} presetPermitId={permit.id} onClose={() => setMon(null)} /> : null}
    </div>
  );
}
