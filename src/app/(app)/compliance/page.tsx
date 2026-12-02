"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, ClipboardCheck, FileBadge, FlaskConical, Plus } from "lucide-react";
import { MonitoringTable } from "@/components/compliance/monitoring-table";
import { MonitoringDialog, PermitDialog } from "@/components/compliance/permit-dialogs";
import { EventPlansTab, InspectionsTab, PolicyReference } from "@/components/compliance/policy-components";
import { ProcessFlow } from "@/components/compliance/process-flow";
import { PageHeader } from "@/components/layout/page-header";
import { readQueryParam } from "@/components/shared/use-table";
import { Badge, SampleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, StatCard, Tabs } from "@/components/ui/misc";
import { Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { useAuth } from "@/lib/auth/auth-provider";
import { evaluateResult, inspectionScore, nextSmrDue, permitStatus, permitStatusVariant } from "@/lib/compliance";
import { useData } from "@/lib/data/data-provider";
import type { MonitoringResult } from "@/lib/types";
import { formatDate, formatPercent } from "@/lib/utils";

type Tab = "permits" | "monitoring" | "policy" | "process" | "inspections" | "events";
const TABS: Tab[] = ["permits", "monitoring", "policy", "process", "inspections", "events"];

export default function CompliancePage() {
  const { data } = useData();
  const [tab, setTab] = useState<Tab>("permits");
  useEffect(() => {
    const t = readQueryParam("tab") as Tab;
    if (TABS.includes(t)) setTab(t);
  }, []);
  const today = useMemo(() => new Date(), []);
  const statuses = data.env_permits.map((p) => permitStatus(p, today).status);
  const exceedances = data.monitoring_results.filter((r) => evaluateResult(r, data.env_permits.find((p) => p.id === r.permitId)).some((c) => c.exceeds));
  const scores = data.policy_inspections.map((i) => inspectionScore(i).ratio).filter((x): x is number => x !== null);
  const smr = nextSmrDue(today);

  return (
    <div>
      <PageHeader
        title="Environmental Compliance"
        description="EMB permits and registrations, effluent monitoring, the PSU Policy on Waste Management and Pollution Control, and the Waste Disposal process manual."
        breadcrumbs={[{ label: "Environmental Compliance" }]}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Permits & registrations" value={data.env_permits.length} hint={`${statuses.filter((s) => s === "Valid" || s === "No expiry stated").length} valid · ${statuses.filter((s) => s === "Renewal due soon").length} due for renewal`} icon={<FileBadge />} />
        <StatCard label="Next SMR due" value={formatDate(smr.due)} hint={`Q${smr.quarter} — ${smr.coverage} (PTO & discharge permit)`} icon={<CalendarClock />} tone="gold" />
        <StatCard label="Results exceeding standards" value={exceedances.length} hint="Effluent monitoring results" icon={<FlaskConical />} tone={exceedances.length ? "danger" : "success"} />
        <StatCard label="Policy compliance" value={scores.length ? formatPercent(scores.reduce((a, b) => a + b, 0) / scores.length, 0) : "—"} hint={`Mean over ${scores.length} inspection(s)`} icon={<ClipboardCheck />} tone="success" />
      </div>
      <Tabs
        className="mb-5"
        value={tab}
        onChange={(t) => {
          setTab(t);
          window.history.replaceState(null, "", `/compliance?tab=${t}`);
        }}
        tabs={[
          { value: "permits", label: "Permits & registrations", count: data.env_permits.length },
          { value: "monitoring", label: "Effluent monitoring", count: data.monitoring_results.length },
          { value: "policy", label: "Waste policy" },
          { value: "process", label: "Waste disposal process" },
          { value: "inspections", label: "Policy inspections", count: data.policy_inspections.length },
          { value: "events", label: "Event waste plans", count: data.event_waste_plans.length },
        ]}
      />
      {tab === "permits" ? <PermitsTab /> : null}
      {tab === "monitoring" ? <MonitoringTab /> : null}
      {tab === "policy" ? <PolicyReference /> : null}
      {tab === "process" ? <ProcessFlow /> : null}
      {tab === "inspections" ? <InspectionsTab /> : null}
      {tab === "events" ? <EventPlansTab /> : null}
    </div>
  );
}

function PermitsTab() {
  const { data } = useData();
  const { can } = useAuth();
  const [adding, setAdding] = useState(false);
  const today = useMemo(() => new Date(), []);
  const permits = [...data.env_permits].sort((a, b) => a.campus.localeCompare(b.campus) || a.permitType.localeCompare(b.permitType));
  return (
    <div className="space-y-4">
      <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900 ring-1 ring-brand-100">
        JD duty 4: attend to all permitting and registration requirements before construction, installation or operation of pollution sources and control facilities. Renewal applications
        must be filed on or before the expiry date (PTO condition 3, discharge permit condition 10).
      </p>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Register</CardTitle>
            <CardDescription>Open a permit for its conditions, annexes, SMR schedule, monitoring results and scanned copy.</CardDescription>
          </div>
          {can("create") ? (
            <Button onClick={() => setAdding(true)}>
              <Plus /> Add permit
            </Button>
          ) : null}
        </CardHeader>
        {permits.length === 0 ? (
          <EmptyState title="No permits registered" />
        ) : (
          <TableWrap>
            <Table>
              <THead>
                <TR>
                  <TH>Permit / registration</TH>
                  <TH>Establishment</TH>
                  <TH>Issued</TH>
                  <TH>Expiry</TH>
                  <TH>Status</TH>
                  <TH>Files</TH>
                </TR>
              </THead>
              <TBody>
                {permits.map((p) => {
                  const st = permitStatus(p, today);
                  const files = data.documents.filter((d) => d.linkedType === "env_permit" && d.linkedId === p.id).length;
                  return (
                    <TR key={p.id}>
                      <TD>
                        <Link href={`/compliance/permits/${p.id}`} className="font-medium text-brand-800 hover:underline">
                          {p.permitNo}
                        </Link>{" "}
                        <SampleBadge show={!!p.isSample} />
                        <p className="text-xs text-slate-500">{p.permitType}</p>
                      </TD>
                      <TD className="max-w-72 text-xs">{p.establishment || p.campus}</TD>
                      <TD className="whitespace-nowrap">{formatDate(p.dateIssued)}</TD>
                      <TD className="whitespace-nowrap">{p.expiryDate ? formatDate(p.expiryDate) : "—"}</TD>
                      <TD>
                        <Badge variant={permitStatusVariant(st.status)}>{st.status}</Badge>
                        {st.days !== null && st.days >= 0 ? <p className="mt-0.5 text-xs text-slate-500">{st.days} days left</p> : null}
                      </TD>
                      <TD>{files ? <Badge variant="brand">{files}</Badge> : <span className="text-xs text-slate-400">No scan yet</span>}</TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </TableWrap>
        )}
      </Card>
      {adding ? <PermitDialog permit={null} onClose={() => setAdding(false)} /> : null}
    </div>
  );
}

function MonitoringTab() {
  const { data } = useData();
  const { can } = useAuth();
  const [dialog, setDialog] = useState<{ r: MonitoringResult | null } | null>(null);
  return (
    <div className="space-y-4">
      <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
        Discharge permit condition 8: conduct wastewater sampling annually per source and submit analyses for the listed parameters; desludge regularly through a DOH-accredited desludger (not
        more than one year from submission). JD duty 13: report any exceedance in writing within 24 hours of securing the laboratory results.
      </p>
      <Card>
        <CardHeader>
          <CardTitle>Laboratory results</CardTitle>
          {can("create") ? (
            <Button onClick={() => setDialog({ r: null })}>
              <Plus /> Record results
            </Button>
          ) : null}
        </CardHeader>
        <MonitoringTable results={data.monitoring_results} onEdit={(r) => setDialog({ r })} />
      </Card>
      {dialog ? <MonitoringDialog record={dialog.r} onClose={() => setDialog(null)} /> : null}
    </div>
  );
}
