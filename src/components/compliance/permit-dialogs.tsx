"use client";

import { useState } from "react";
import { AlertTriangle, Save } from "lucide-react";
import { formRecord, RecordFormDialog, toStringValues, type FieldDef } from "@/components/shared/record-form";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useFeedback } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { evaluateResult } from "@/lib/compliance";
import { useData } from "@/lib/data/data-provider";
import { PERMIT_TYPES } from "@/lib/reference/permits";
import type { EnvPermit, IncidentReport, MonitoringResult, PermitType } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const pipeRows = (s: string) => lines(s).map((l) => l.split("|").map((x) => x.trim()));

export function PermitDialog({ permit, onClose }: { permit: EnvPermit | null; onClose: () => void }) {
  const { settings, create, update } = useData();
  const { toast } = useFeedback();
  const fields: FieldDef[] = [
    { key: "permitType", label: "Type", type: "select", required: true, options: PERMIT_TYPES.map((p) => p.type), wide: true },
    { key: "permitNo", label: "Permit / registration no.", type: "text", required: true },
    { key: "applicationType", label: "Application type", type: "select", options: ["New", "Renewal"] },
    { key: "campus", label: "Campus / establishment", type: "select", required: true, options: settings.campuses },
    { key: "establishment", label: "Name of establishment (as on permit)", type: "text" },
    { key: "facilityAddress", label: "Facility address", type: "text", wide: true },
    { key: "dateIssued", label: "Date issued", type: "date", required: true },
    {
      key: "expiryDate",
      label: "Expiry date",
      type: "date",
      hint: "Leave blank if the document states no expiry.",
      validate: (v, all) => (v && all.dateIssued && v <= all.dateIssued ? "Expiry must be after the issue date." : ""),
    },
    { key: "issuingOffice", label: "Issuing office", type: "text", wide: true },
    { key: "legalBasis", label: "Legal basis", type: "text", wide: true },
    { key: "smrQuarterly", label: "Quarterly SMR schedule on permit", type: "select", required: true, options: [{ value: "yes", label: "Yes (1–15 Apr/Jul/Oct/Jan)" }, { value: "no", label: "No / not stated" }] },
    { key: "signatory", label: "Signatory", type: "text" },
    { key: "conditions", label: "Conditions (one per line, in order)", type: "textarea", wide: true },
    { key: "wasteClasses", label: "Waste classes — “class | waste number” per line (HWG)", type: "textarea", wide: true },
    { key: "equipment", label: "Equipment annex — “ID | APSI | capacity | brand | fuel | APCD” per line (PTO)", type: "textarea", wide: true },
    { key: "effluentLimits", label: "Effluent parameters — “parameter | standard” per line (discharge permit)", type: "textarea", wide: true },
    { key: "dischargeLimit", label: "Discharge flow limit", type: "text" },
    { key: "receivingBody", label: "Receiving body of water / class", type: "text" },
    { key: "remarks", label: "Remarks", type: "textarea", wide: true },
  ];
  const initial = permit
    ? {
        ...toStringValues(permit, ["permitType", "permitNo", "applicationType", "campus", "establishment", "facilityAddress", "dateIssued", "expiryDate", "issuingOffice", "legalBasis", "signatory", "dischargeLimit", "receivingBody", "remarks"]),
        smrQuarterly: permit.smrQuarterly ? "yes" : "no",
        conditions: permit.conditions.join("\n"),
        wasteClasses: permit.wasteClasses.map((w) => `${w.wasteClass} | ${w.wasteNumber}`).join("\n"),
        equipment: permit.equipment.map((e) => [e.id, e.apsi, e.capacity, e.brand, e.fuel, e.apcd].join(" | ")).join("\n"),
        effluentLimits: permit.effluentLimits.map((e) => `${e.parameter} | ${e.standard}`).join("\n"),
      }
    : { ...Object.fromEntries(fields.map((f) => [f.key, ""])), smrQuarterly: "no", issuingOffice: "DENR Environmental Management Bureau, Region 1" };
  return (
    <RecordFormDialog
      open
      size="xl"
      onClose={onClose}
      title={permit ? `Edit ${permit.permitNo}` : "Add permit / registration"}
      description="Enter details exactly as printed on the permit or certificate. Attach the scanned document from the permit page."
      fields={fields}
      initial={initial}
      onSubmit={async (v) => {
        const typed = formRecord<Omit<EnvPermit, "id" | "createdAt" | "updatedAt">>(v, {
          permitType: v.permitType as PermitType,
          applicationType: v.applicationType as EnvPermit["applicationType"],
          smrQuarterly: v.smrQuarterly === "yes",
          conditions: lines(v.conditions),
          wasteClasses: pipeRows(v.wasteClasses).map(([wasteClass = "", wasteNumber = ""]) => ({ wasteClass, wasteNumber })),
          equipment: pipeRows(v.equipment).map(([id = "", apsi = "", capacity = "", brand = "", fuel = "", apcd = ""]) => ({ id, apsi, capacity, brand, fuel, apcd })),
          effluentLimits: pipeRows(v.effluentLimits).map(([parameter = "", standard = ""]) => ({ parameter, standard })),
          fees: permit?.fees ?? [],
          source: permit?.source ?? "Entered in system",
        });
        if (permit) await update("env_permits", permit.id, typed, { audit: `Updated permit ${v.permitNo}` });
        else await create("env_permits", typed, { audit: `Added permit ${v.permitNo}` });
        toast.success("Permit saved");
      }}
    />
  );
}

/** Laboratory results vs the permit's effluent standards; offers a 24-hour exceedance report. */
export function MonitoringDialog({ record, presetPermitId, onClose }: { record: MonitoringResult | null; presetPermitId?: string; onClose: () => void }) {
  const { data, create, update } = useData();
  const { toast } = useFeedback();
  const permits = data.env_permits.filter((p) => p.effluentLimits.length > 0);
  const [permitId, setPermitId] = useState(record?.permitId ?? presetPermitId ?? permits[0]?.id ?? "");
  const permit = data.env_permits.find((p) => p.id === permitId);
  const [sampleDate, setSampleDate] = useState(record?.sampleDate ?? "");
  const [resultsDate, setResultsDate] = useState(record?.resultsDate ?? "");
  const [laboratory, setLaboratory] = useState(record?.laboratory ?? "");
  const [remarks, setRemarks] = useState(record?.remarks ?? "");
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries((record?.values ?? []).map((v) => [v.parameter, v.value === null ? "" : String(v.value)])));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const values = (permit?.effluentLimits ?? []).map((l) => {
    const t = (vals[l.parameter] ?? "").trim();
    return { parameter: l.parameter, value: t === "" ? null : Number(t) };
  });
  const checks = evaluateResult({ values }, permit);
  const exceed = checks.filter((c) => c.exceeds);

  async function save() {
    const e: Record<string, string> = {};
    if (!permit) e.permit = "Choose the permit.";
    if (!sampleDate) e.sampleDate = "Sampling date is required.";
    if (resultsDate && sampleDate && resultsDate < sampleDate) e.resultsDate = "Results cannot precede sampling.";
    for (const v of values) if (v.value !== null && (!isFinite(v.value) || v.value < 0)) e[v.parameter] = "Enter a non-negative number.";
    if (!values.some((v) => v.value !== null)) e.values = "Enter at least one result.";
    setErrors(e);
    if (Object.keys(e).length || !permit) return;
    setBusy(true);
    try {
      const rec = { permitId, campus: permit.campus, sampleDate, resultsDate, laboratory, values, remarks, incidentId: record?.incidentId ?? "" };
      let saved: MonitoringResult;
      if (record) saved = await update("monitoring_results", record.id, rec, { audit: `Updated monitoring results (${permit.permitNo})` });
      else saved = await create("monitoring_results", rec, { audit: `Recorded monitoring results (${permit.permitNo})` });
      if (exceed.length && !saved.incidentId) {
        const occurred = resultsDate ? new Date(`${resultsDate}T08:00`).toISOString() : new Date().toISOString();
        const inc = await create(
          "incident_reports",
          {
            officerId: "",
            campus: permit.campus,
            incidentType: "Exceedance of effluent and/or emission standards",
            occurredAt: occurred,
            location: `${permit.establishment || permit.campus} — ${permit.permitNo}`,
            causes: "To be determined",
            description: `Laboratory results (sampled ${formatDate(sampleDate)}${laboratory ? `, ${laboratory}` : ""}) exceed the permit standards: ${exceed.map((x) => `${x.parameter} ${x.value} ${x.unit} (standard ${x.standard})`).join("; ")}.`,
            estimatedAmountReleased: "",
            interimMeasures: "",
            reportedToEmbAt: "",
            status: "Open",
          } as Omit<IncidentReport, "id" | "createdAt" | "updatedAt">,
          { audit: `Opened 24-hour exceedance report (${permit.permitNo})` },
        );
        await update("monitoring_results", saved.id, { incidentId: inc.id }, { audit: false });
        toast.warning("Exceedance recorded", "An incident report was opened. JD duty 13: report in writing to EMB within 24 hours of securing the results.");
      } else toast.success("Monitoring results saved", exceed.length ? undefined : "All entered values are within the permit standards.");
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
      size="lg"
      title={record ? "Edit monitoring results" : "Record laboratory results"}
      description="Effluent analysis by a DENR-recognized laboratory (discharge permit conditions 2 and 8)."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={busy}>
            <Save /> Save results
          </Button>
        </>
      }
    >
      {permits.length === 0 ? (
        <p className="text-sm text-slate-500">No permit with effluent standards is registered.</p>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Permit" htmlFor="mr-permit" required error={errors.permit} className="sm:col-span-2">
              <Select id="mr-permit" value={permitId} onChange={(e) => setPermitId(e.target.value)}>
                {permits.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.permitNo} — {p.permitType}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Sampling date" htmlFor="mr-sample" required error={errors.sampleDate}>
              <Input id="mr-sample" type="date" value={sampleDate} onChange={(e) => setSampleDate(e.target.value)} />
            </Field>
            <Field label="Date results secured" htmlFor="mr-results" error={errors.resultsDate} hint="Starts the 24-hour reporting clock if a standard is exceeded.">
              <Input id="mr-results" type="date" value={resultsDate} onChange={(e) => setResultsDate(e.target.value)} />
            </Field>
            <Field label="Laboratory" htmlFor="mr-lab" className="sm:col-span-2">
              <Input id="mr-lab" value={laboratory} onChange={(e) => setLaboratory(e.target.value)} placeholder="DENR-recognized environmental laboratory" />
            </Field>
          </div>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2 text-left">Parameter</th>
                  <th className="px-3 py-2 text-left">Standard</th>
                  <th className="px-3 py-2 text-left">Result</th>
                  <th className="px-3 py-2 text-left">Check</th>
                </tr>
              </thead>
              <tbody>
                {checks.map((c) => (
                  <tr key={c.parameter} className="border-t border-slate-100">
                    <td className="px-3 py-1.5 font-medium">{c.parameter}</td>
                    <td className="px-3 py-1.5 text-slate-600">{c.standard}</td>
                    <td className="px-3 py-1.5">
                      <div className="flex items-center gap-2">
                        <Input
                          aria-label={`${c.parameter} result`}
                          inputMode="decimal"
                          className={cn("h-8 w-28", errors[c.parameter] && "border-red-500")}
                          value={vals[c.parameter] ?? ""}
                          onChange={(e) => setVals((x) => ({ ...x, [c.parameter]: e.target.value }))}
                        />
                        <span className="text-xs text-slate-500">{c.unit}</span>
                      </div>
                    </td>
                    <td className="px-3 py-1.5 text-xs">
                      {c.value === null ? <span className="text-slate-400">—</span> : c.exceeds ? <span className="font-semibold text-red-600">Exceeds</span> : <span className="text-emerald-700">Within standard</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {errors.values ? <p className="text-xs text-red-600">{errors.values}</p> : null}
          {exceed.length ? (
            <p className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              {exceed.length} parameter(s) exceed the standard. Saving will open a 24-hour exceedance incident report (JD duty 13).
            </p>
          ) : null}
          <Field label="Remarks" htmlFor="mr-remarks">
            <Textarea id="mr-remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={2} />
          </Field>
        </div>
      )}
    </Dialog>
  );
}

