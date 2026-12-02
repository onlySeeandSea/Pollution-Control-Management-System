"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { useData } from "@/lib/data/data-provider";
import { PM_BRANCHES, PM_DEFINITIONS, PM_HEADER, PM_PURPOSE, PM_RECORDS, PM_REFERENCES, PM_SCOPE, PM_TRUNK, type PmStep } from "@/lib/reference/process-manual";
import { POLICY_WASTE_CATEGORIES } from "@/lib/reference/waste-policy";
import { cn, formatNumber, sum } from "@/lib/utils";

function Connector() {
  return (
    <div className="flex justify-center py-1 text-slate-400" aria-hidden>
      <ArrowDown className="size-4" />
    </div>
  );
}

function StepBox({ step, active, onSelect, color }: { step: PmStep; active: boolean; onSelect: (s: PmStep) => void; color?: string }) {
  const base = "w-full text-center text-[11px] font-semibold leading-snug tracking-wide transition cursor-pointer";
  if (step.shape === "terminal")
    return <div className="mx-auto w-28 rounded-full border-2 border-brand-700 bg-white px-3 py-1.5 text-center text-xs font-bold text-brand-800">{step.label}</div>;
  if (step.shape === "decision")
    return (
      <button type="button" onClick={() => onSelect(step)} className="group mx-auto flex size-36 items-center justify-center" aria-pressed={active}>
        <span className={cn("flex size-24 rotate-45 items-center justify-center border-2 bg-white transition", active ? "border-gold-500 bg-gold-50" : "border-brand-700 group-hover:bg-brand-50")}>
          <span className={cn(base, "-rotate-45 px-1 text-brand-900")}>{step.label}</span>
        </span>
      </button>
    );
  return (
    <button
      type="button"
      onClick={() => onSelect(step)}
      aria-pressed={active}
      className={cn(base, "rounded-md border-2 bg-white px-3 py-2.5 text-ink", active ? "border-gold-500 bg-gold-50" : "border-slate-300 hover:border-brand-400 hover:bg-brand-50")}
      style={color && !active ? { borderLeftColor: color, borderLeftWidth: 5 } : undefined}
      title={step.sourceLabel ? `Source label: ${step.sourceLabel}` : undefined}
    >
      {step.label}
    </button>
  );
}

export function ProcessFlow() {
  const { data } = useData();
  const [selected, setSelected] = useState<PmStep>(PM_TRUNK[1]);
  const year = new Date().getFullYear();
  const totals = (cat: string) => sum(data.waste_dispositions.filter((r) => r.category === cat && r.dispositionDate.startsWith(String(year))).map((r) => r.quantityKg));

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>
              {PM_HEADER.subject} — {PM_HEADER.manual}
            </CardTitle>
            <CardDescription>
              Section: {PM_HEADER.section} · Code {PM_HEADER.code} (number blank in source) · Revision {PM_HEADER.revisionCode} · Prepared by {PM_HEADER.preparedBy}; reviewed by {PM_HEADER.reviewedBy}; approved by the {PM_HEADER.approvedBy}.
            </CardDescription>
          </div>
          <Badge variant="brand">Read-only reference</Badge>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm text-slate-700 lg:grid-cols-2">
          <div>
            <p className="font-medium text-ink">1. Purpose</p>
            <p className="mt-1">{PM_PURPOSE}</p>
          </div>
          <div>
            <p className="font-medium text-ink">2. Scope</p>
            <p className="mt-1">{PM_SCOPE}</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>6. Procedure — activity flow</CardTitle>
              <CardDescription>Select a step to see who is responsible and what is done. Each route ends in an entry in the waste disposition log.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="mx-auto max-w-sm">
              {PM_TRUNK.map((s, i) => (
                <Fragment key={s.id}>
                  {i > 0 ? <Connector /> : null}
                  <StepBox step={s} active={selected.id === s.id} onSelect={setSelected} />
                </Fragment>
              ))}
            </div>
            <div className="mx-6 mb-1 hidden h-4 rounded-t-lg border-x-2 border-t-2 border-slate-300 sm:block" aria-hidden />
            <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
              {PM_BRANCHES.map((b) => {
                const cat = POLICY_WASTE_CATEGORIES.find((c) => c.key === b.category);
                return (
                  <div key={b.key} className="rounded-xl bg-slate-50 p-3">
                    <div className="mb-2 flex items-center gap-2">
                      <span className="flex size-7 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: cat?.color }}>
                        {b.key}
                      </span>
                      <span className="text-xs font-semibold text-ink">{b.label}</span>
                    </div>
                    {b.steps.map((s, i) => (
                      <Fragment key={s.id}>
                        {i > 0 ? <Connector /> : null}
                        <StepBox step={s} active={selected.id === s.id} onSelect={setSelected} color={cat?.color} />
                      </Fragment>
                    ))}
                    <Connector />
                    <div className="mx-auto w-20 rounded-full border-2 border-brand-700 bg-white py-1 text-center text-xs font-bold text-brand-800">END</div>
                    <Link href="/wacs?tab=disposition" className="mt-3 block rounded-md bg-white px-2 py-1.5 text-center text-xs text-slate-600 ring-1 ring-slate-200 hover:text-brand-700">
                      {formatNumber(totals(b.category))} kg recorded in {year} → {b.dispositions.join(" / ")}
                    </Link>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
        <div className="space-y-5">
          <Card className="xl:sticky xl:top-20">
            <CardHeader>
              <CardTitle>Selected step</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="font-semibold text-ink">{selected.label}</p>
              {selected.sourceLabel ? <p className="text-xs text-slate-500">As printed in the source: “{selected.sourceLabel}”</p> : null}
              <p>
                <span className="text-slate-500">Responsible: </span>
                {selected.responsible || "—"}
              </p>
              <p className="text-slate-700">{selected.details || "—"}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>5. References</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
                {PM_REFERENCES.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>4. Records</CardTitle>
            <CardDescription>Upload these under the matching Document Management category; the register shows the date until which each must be kept.</CardDescription>
          </div>
        </CardHeader>
        <TableWrap>
          <Table>
            <THead>
              <TR>
                <TH>Files / folders</TH>
                <TH>Location</TH>
                <TH>Retention criteria</TH>
                <TH>Retention period</TH>
                <TH>Disposal method</TH>
                <TH>In system</TH>
              </TR>
            </THead>
            <TBody>
              {PM_RECORDS.map((r) => (
                <TR key={r.file}>
                  <TD className="font-medium text-ink">{r.file}</TD>
                  <TD>{r.location}</TD>
                  <TD>{r.criteria}</TD>
                  <TD>{r.retentionYears} years</TD>
                  <TD>{r.disposal}</TD>
                  <TD className="text-xs">
                    {data.documents.filter((d) => d.category === r.category).length} file(s) in “{r.category}”
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </TableWrap>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>3. Definition of terms</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-3 text-sm md:grid-cols-2">
            {PM_DEFINITIONS.map((d) => (
              <div key={d.term}>
                <dt className="font-medium text-ink">{d.term}</dt>
                <dd className="text-slate-600">{d.text}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
