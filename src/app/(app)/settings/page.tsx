"use client";

import { useState } from "react";
import { Check, Database, Download, FlaskConical, RotateCcw, Save, Trash2, X } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFeedback } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Tabs } from "@/components/ui/misc";
import { Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { useAuth } from "@/lib/auth/auth-provider";
import { ALL_PERMISSIONS, DEMO_ACCOUNTS, permissionsFor, ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/auth/roles";
import { useData } from "@/lib/data/data-provider";
import { downloadBlob, stamp } from "@/lib/export/download";
import { ENTITY_NAMES, type Role } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

type Tab = "lists" | "signatories" | "users" | "data" | "audit";

export default function SettingsPage() {
  const [tab, setTab] = useState<Tab>("lists");
  return (
    <div>
      <PageHeader title="Settings" description="Institutional lists, report signatories, users and roles, data management and the audit log." breadcrumbs={[{ label: "Settings" }]} />
      <Tabs
        className="mb-5"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "lists", label: "Campuses & buildings" },
          { value: "signatories", label: "Report signatories" },
          { value: "users", label: "Users & roles" },
          { value: "data", label: "Data" },
          { value: "audit", label: "Audit log" },
        ]}
      />
      {tab === "lists" ? <ListsTab /> : null}
      {tab === "signatories" ? <SignatoriesTab /> : null}
      {tab === "users" ? <UsersTab /> : null}
      {tab === "data" ? <DataTab /> : null}
      {tab === "audit" ? <AuditTab /> : null}
    </div>
  );
}

function ListsTab() {
  const { settings, saveSettings } = useData();
  const { can } = useAuth();
  const { toast } = useFeedback();
  const [institutionName, setInstitutionName] = useState(settings.institutionName);
  const [officeName, setOfficeName] = useState(settings.officeName);
  const [campuses, setCampuses] = useState(settings.campuses.join("\n"));
  const [buildings, setBuildings] = useState(settings.buildings.join("\n"));
  const [busy, setBusy] = useState(false);
  const editable = can("manage_settings");
  const lines = (s: string) => Array.from(new Set(s.split("\n").map((x) => x.trim()).filter(Boolean)));
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Institution and lists</CardTitle>
          <CardDescription>Used in forms, filters and report headers. One entry per line.</CardDescription>
        </div>
        {!editable ? <Badge>Read-only — administrators only</Badge> : null}
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <Field label="Institution name" htmlFor="s-inst">
          <Input id="s-inst" value={institutionName} onChange={(e) => setInstitutionName(e.target.value)} disabled={!editable} />
        </Field>
        <Field label="Office name" htmlFor="s-office">
          <Input id="s-office" value={officeName} onChange={(e) => setOfficeName(e.target.value)} disabled={!editable} />
        </Field>
        <Field label="Campuses" htmlFor="s-campuses" hint="The AOP refers to “9 campuses and the PSU-GLH”; names are editable.">
          <Textarea id="s-campuses" rows={12} value={campuses} onChange={(e) => setCampuses(e.target.value)} disabled={!editable} />
        </Field>
        <Field label="Office buildings" htmlFor="s-buildings" hint="From the WASTE CLASSIFICATION sheet (“Registar” corrected to “Registrar”).">
          <Textarea id="s-buildings" rows={12} value={buildings} onChange={(e) => setBuildings(e.target.value)} disabled={!editable} />
        </Field>
        {editable ? (
          <div className="flex justify-end md:col-span-2">
            <Button
              loading={busy}
              onClick={async () => {
                const c = lines(campuses);
                const b = lines(buildings);
                if (!institutionName.trim() || !officeName.trim()) return toast.warning("Institution and office names are required");
                if (!c.length || !b.length) return toast.warning("Keep at least one campus and one building");
                setBusy(true);
                try {
                  await saveSettings({ institutionName: institutionName.trim(), officeName: officeName.trim(), campuses: c, buildings: b });
                  toast.success("Settings saved");
                } catch (e) {
                  toast.error("Could not save", e instanceof Error ? e.message : String(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Save /> Save lists
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function SignatoriesTab() {
  const { settings, saveSettings } = useData();
  const { can } = useAuth();
  const { toast } = useFeedback();
  const [v, setV] = useState({
    aopPreparedBy: settings.aopPreparedBy,
    aopPreparedByTitle: settings.aopPreparedByTitle,
    aopNotedBy: settings.aopNotedBy,
    aopNotedByTitle: settings.aopNotedByTitle,
    reportPreparedBy: settings.reportPreparedBy,
    reportPreparedByTitle: settings.reportPreparedByTitle,
    reportApprovedBy: settings.reportApprovedBy,
    reportApprovedByTitle: settings.reportApprovedByTitle,
  });
  const editable = can("manage_settings");
  const field = (k: keyof typeof v, label: string) => (
    <Field label={label} htmlFor={`sig-${k}`}>
      <Input id={`sig-${k}`} value={v[k]} onChange={(e) => setV((x) => ({ ...x, [k]: e.target.value }))} disabled={!editable} />
    </Field>
  );
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>AOP reports</CardTitle>
            <CardDescription>Defaults are the signatories printed on “AOP for WMPC 2028.docx”.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {field("aopPreparedBy", "Prepared by")}
          {field("aopPreparedByTitle", "Title")}
          {field("aopNotedBy", "Noted")}
          {field("aopNotedByTitle", "Title")}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>WACS, PCO and other reports</CardTitle>
            <CardDescription>Not specified in the source documents — left blank unless your office sets them. Blank signatories are not printed.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {field("reportPreparedBy", "Prepared by")}
          {field("reportPreparedByTitle", "Title")}
          {field("reportApprovedBy", "Approved by")}
          {field("reportApprovedByTitle", "Title")}
        </CardContent>
      </Card>
      {editable ? (
        <div className="flex justify-end lg:col-span-2">
          <Button
            onClick={async () => {
              await saveSettings(v);
              toast.success("Signatories saved");
            }}
          >
            <Save /> Save signatories
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function UsersTab() {
  const { data, mode, update } = useData();
  const { can, user } = useAuth();
  const { toast } = useFeedback();
  const profiles = mode === "demo" ? DEMO_ACCOUNTS.map((a) => ({ ...a, isDemo: true })) : data.profiles.map((p) => ({ ...p, isDemo: false }));
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Users</CardTitle>
            <CardDescription>
              {mode === "demo"
                ? "Demonstration Mode uses four sample accounts, one per role. Connect Supabase for real accounts."
                : "Accounts are created at sign-up with Viewer access. Administrators assign roles here."}
            </CardDescription>
          </div>
        </CardHeader>
        <TableWrap>
          <Table>
            <THead>
              <TR>
                <TH>Name</TH>
                <TH>Email</TH>
                <TH>Campus</TH>
                <TH>Role</TH>
              </TR>
            </THead>
            <TBody>
              {profiles.map((p) => (
                <TR key={p.id}>
                  <TD className="font-medium text-ink">
                    {p.fullName || "—"} {p.id === user?.id ? <Badge variant="brand">You</Badge> : null}
                  </TD>
                  <TD>{p.email}</TD>
                  <TD>{p.campus || "—"}</TD>
                  <TD>
                    {!p.isDemo && can("manage_users") && p.id !== user?.id ? (
                      <Select
                        aria-label={`Role of ${p.fullName}`}
                        value={p.role}
                        className="h-8 w-52"
                        onChange={async (e) => {
                          await update("profiles", p.id, { role: e.target.value as Role }, { audit: `Changed role of ${p.email} to ${ROLE_LABELS[e.target.value as Role]}` });
                          toast.success("Role updated");
                        }}
                      >
                        {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS[r]}
                          </option>
                        ))}
                      </Select>
                    ) : (
                      <Badge variant="brand">{ROLE_LABELS[p.role]}</Badge>
                    )}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </TableWrap>
      </Card>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Role permissions</CardTitle>
            <CardDescription>Proposed roles (the documents name positions, not system roles). Enforced in the interface and by Supabase row-level security.</CardDescription>
          </div>
        </CardHeader>
        <TableWrap>
          <Table>
            <THead>
              <TR>
                <TH>Role</TH>
                {ALL_PERMISSIONS.map((p) => (
                  <TH key={p} className="text-center">
                    {p.replace("_", " ")}
                  </TH>
                ))}
              </TR>
            </THead>
            <TBody>
              {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                <TR key={r}>
                  <TD>
                    <p className="font-medium text-ink">{ROLE_LABELS[r]}</p>
                    <p className="text-xs text-slate-500">{ROLE_DESCRIPTIONS[r]}</p>
                  </TD>
                  {ALL_PERMISSIONS.map((p) => (
                    <TD key={p} className="text-center">
                      {permissionsFor(r).includes(p) ? <Check className="mx-auto size-4 text-emerald-600" aria-label="Allowed" /> : <X className="mx-auto size-4 text-slate-300" aria-label="Not allowed" />}
                    </TD>
                  ))}
                </TR>
              ))}
            </TBody>
          </Table>
        </TableWrap>
      </Card>
    </div>
  );
}

function DataTab() {
  const { data, mode, resetDemo, loadSample, removeSample, initializeReference, isEmpty } = useData();
  const { can } = useAuth();
  const { toast, confirm } = useFeedback();
  const [busy, setBusy] = useState("");
  const admin = can("manage_settings");
  const sampleCount = ENTITY_NAMES.reduce((n, e) => n + (data[e] as { isSample?: boolean }[]).filter((r) => r.isSample && e !== "profiles").length, 0);
  const run = async (key: string, fn: () => Promise<void>, done: string) => {
    setBusy(key);
    try {
      await fn();
      toast.success(done);
    } catch (e) {
      toast.error("Operation failed", e instanceof Error ? e.message : String(e));
    } finally {
      setBusy("");
    }
  };
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {mode === "demo" ? <FlaskConical className="size-4 text-gold-600" /> : <Database className="size-4 text-emerald-600" />}
            Storage mode
          </CardTitle>
          <Badge variant={mode === "demo" ? "gold" : "success"}>{mode === "demo" ? "Demonstration Mode" : "Supabase"}</Badge>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-700">
          {mode === "demo" ? (
            <>
              <p>Records are saved in this browser (localStorage) and uploaded files in IndexedDB. They persist across reloads on this device only.</p>
              <p>
                To use a shared database, set <code className="rounded bg-slate-100 px-1">NEXT_PUBLIC_SUPABASE_URL</code> and <code className="rounded bg-slate-100 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> and run the SQL in{" "}
                <code className="rounded bg-slate-100 px-1">supabase/migrations</code> (see README).
              </p>
            </>
          ) : (
            <p>Records are stored in Supabase PostgreSQL and files in the private “documents” Storage bucket. Access is enforced by row-level security.</p>
          )}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 pt-2 text-xs">
            {ENTITY_NAMES.filter((e) => e !== "app_settings").map((e) => (
              <div key={e} className="flex justify-between border-b border-slate-100 py-1">
                <dt className="text-slate-500">{e}</dt>
                <dd className="tabular">{data[e].length}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Reference and sample data</CardTitle>
            <CardDescription>
              Reference data = the 2028 AOP, the values in the WACS workbook and the three EMB permits. Sample data = fictitious records flagged SAMPLE ({sampleCount} now).
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {!admin ? <p className="text-sm text-slate-500">Only administrators can change data in bulk.</p> : null}
          {admin && (isEmpty || !data.aop_plans.length) ? (
            <Button className="w-full justify-start" variant="secondary" loading={busy === "ref"} onClick={() => run("ref", initializeReference, "Reference data loaded")}>
              <Database /> Load reference data (AOP 2028, WACS workbook, EMB permits)
            </Button>
          ) : null}
          {admin ? (
            <Button className="w-full justify-start" variant="outline" loading={busy === "load"} disabled={sampleCount > 0} onClick={() => run("load", loadSample, "Sample data loaded")}>
              <FlaskConical /> Load sample data {sampleCount > 0 ? "(already loaded)" : ""}
            </Button>
          ) : null}
          {admin ? (
            <Button
              className="w-full justify-start"
              variant="outline"
              loading={busy === "remove"}
              disabled={sampleCount === 0}
              onClick={async () => {
                if (await confirm({ title: "Remove all sample data?", description: `${sampleCount} records flagged SAMPLE will be deleted. Reference data and your own records are kept.`, destructive: true, confirmLabel: "Remove" }))
                  await run("remove", removeSample, "Sample data removed");
              }}
            >
              <Trash2 /> Remove all sample data
            </Button>
          ) : null}
          {admin && mode === "demo" ? (
            <Button
              className="w-full justify-start"
              variant="destructive"
              loading={busy === "reset"}
              onClick={async () => {
                if (await confirm({ title: "Reset demonstration data?", description: "Everything stored in this browser is erased and the reference + sample data are reloaded.", destructive: true, confirmLabel: "Reset" }))
                  await run("reset", () => resetDemo(true), "Demonstration data reset");
              }}
            >
              <RotateCcw /> Reset demonstration data
            </Button>
          ) : null}
          <Button
            className="w-full justify-start"
            variant="ghost"
            onClick={() => {
              const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), mode, data }, null, 2)], { type: "application/json" });
              downloadBlob(blob, `pcms-backup-${stamp()}.json`);
              toast.success("Backup downloaded", "Records only; uploaded files are not included.");
            }}
          >
            <Download /> Download records backup (JSON)
          </Button>
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Source documents</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-700">
          <ul className="list-disc space-y-1 pl-5">
            <li>JD-PSU -Pollution-Control OfficerFinal.docx — Campus Pollution Control Officer job description (duties, qualifications, training, competencies)</li>
            <li>AOP for WMPC 2028.docx — 2028 Annual Operational Plan, Waste Management and Pollution Control Office (10 activities, 11 KPIs)</li>
            <li>WACS -standardized form.xlsx — sheets “WASTE CLASSIFICATION” (monthly) and “WACS” (5-day characterization)</li>
            <li>Policy on Waste - Revised 3-10-26 march 11 2026.docx — PSU Policy on Waste Management and Pollution Control (Green PSU for a Greener Future)</li>
            <li>HWG-registration-certificate.pdf — Hazardous Waste Generator Registration OL-G-R1-55-061662 (PSU-GLH)</li>
            <li>PTO-certificate.pdf — Permit to Operate PTO-OL-R01-2024-07094, air pollution source installations (PSU-GLH)</li>
            <li>wwdp-permit.pdf — Wastewater Discharge Permit DP-R01-24-12363 (PSU-GLH)</li>
            <li>psu logo.jpg — official seal, displayed unaltered</li>
          </ul>
          <p className="mt-2 text-xs text-slate-500">Copies are kept unchanged in docs/reference. See docs/REQUIREMENTS.md for the extraction report and open questions.</p>
        </CardContent>
      </Card>
    </div>
  );
}

function AuditTab() {
  const { data } = useData();
  const logs = [...data.audit_logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 100);
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Audit log</CardTitle>
          <CardDescription>Latest 100 changes.</CardDescription>
        </div>
      </CardHeader>
      {logs.length === 0 ? (
        <CardContent className="text-sm text-slate-500">No changes recorded yet.</CardContent>
      ) : (
        <TableWrap>
          <Table>
            <THead>
              <TR>
                <TH>When</TH>
                <TH>User</TH>
                <TH>Action</TH>
                <TH>Summary</TH>
              </TR>
            </THead>
            <TBody>
              {logs.map((l) => (
                <TR key={l.id}>
                  <TD className="whitespace-nowrap text-xs">{formatDateTime(l.createdAt)}</TD>
                  <TD className="text-xs">{l.actor}</TD>
                  <TD>
                    <Badge variant={l.action === "delete" ? "danger" : l.action === "create" || l.action === "upload" ? "success" : "neutral"}>{l.action}</Badge>
                  </TD>
                  <TD className="text-sm">{l.summary}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </TableWrap>
      )}
    </Card>
  );
}
