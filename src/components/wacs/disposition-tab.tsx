"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Recycle, Scale, Search, Trash2, Truck } from "lucide-react";
import { BarList, ChartCard } from "@/components/charts/charts";
import { formRecord, RecordFormDialog, toStringValues, type FieldDef } from "@/components/shared/record-form";
import { ReportActions } from "@/components/shared/report-view";
import { useTable } from "@/components/shared/use-table";
import { SampleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFeedback } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/input";
import { EmptyState, Pagination, StatCard } from "@/components/ui/misc";
import { SortTH, Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { useAuth } from "@/lib/auth/auth-provider";
import { diversionShare, quarterOf } from "@/lib/compliance";
import { useData } from "@/lib/data/data-provider";
import { PM_BRANCHES } from "@/lib/reference/process-manual";
import { DISPOSITION_TYPES, POLICY_WASTE_CATEGORIES } from "@/lib/reference/waste-policy";
import { wasteDispositionReport } from "@/lib/reports";
import type { WasteDisposition } from "@/lib/types";
import { formatDate, formatNumber, formatPercent, sum, todayStr } from "@/lib/utils";

const KEYS = ["dispositionDate", "campus", "category", "disposition", "quantityKg", "reference", "recordedBy", "remarks"];

export function DispositionTab() {
  const { data, settings, create, update, remove } = useData();
  const { can, user } = useAuth();
  const { confirm, toast } = useFeedback();
  const years = Array.from(new Set([...data.waste_dispositions.map((r) => Number(r.dispositionDate.slice(0, 4))), new Date().getFullYear()])).sort((a, b) => b - a);
  const [year, setYear] = useState(years[0]);
  const [quarter, setQuarter] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [campus, setCampus] = useState("");
  const [dialog, setDialog] = useState<{ r: WasteDisposition | null } | null>(null);
  const rows = useMemo(
    () =>
      data.waste_dispositions.filter((r) => {
        const q = quarterOf(r.dispositionDate);
        return q && q.year === year && (!quarter || q.quarter === quarter) && (!campus || r.campus === campus);
      }),
    [data.waste_dispositions, year, quarter, campus],
  );
  const t = useTable(rows, {
    search: (r) => [r.campus, r.category, r.disposition, r.reference, r.recordedBy, r.remarks],
    sorters: { date: (r) => r.dispositionDate, kg: (r) => r.quantityKg, disposition: (r) => r.disposition },
    initialSort: { key: "date", dir: "desc" },
  });
  const total = sum(rows.map((r) => r.quantityKg));
  const fields: FieldDef[] = [
    { key: "dispositionDate", label: "Date weighed", type: "date", required: true },
    { key: "campus", label: "Campus", type: "select", required: true, options: settings.campuses },
    { key: "category", label: "Waste category (Policy II.7)", type: "select", required: true, options: POLICY_WASTE_CATEGORIES.map((c) => ({ value: c.key, label: c.label })), hint: "Special waste includes hazardous waste." },
    {
      key: "disposition",
      label: "Disposition",
      type: "select",
      required: true,
      options: DISPOSITION_TYPES.map((d) => ({ value: d, label: d === "Transported by accredited HW transporter" ? "Released to accredited HW transporter / TSD facility" : d })),
      hint: "Process Manual routes: A Biodegradable → compost · B Residual → LGU · C Recyclable → accredited junk shop · D Hazardous/special → HW storage area → accredited transporter/TSD.",
    },
    {
      key: "quantityKg",
      label: "Quantity (kg)",
      type: "number",
      required: true,
      min: 0,
      validate: (v, all) => (all.category === "Special" && ["Sold to junk shop", "Composted / processed into fertilizer", "Collected by LGU"].includes(all.disposition) ? "Special/hazardous waste must go to the HW facility or an accredited transporter (Policy II.8)." : Number(v) === 0 ? "Enter a quantity greater than 0." : ""),
    },
    {
      key: "reference",
      label: "Reference (receipt, slip, manifest no.)",
      type: "text",
      validate: (v, all) =>
        all.disposition === "Transported by accredited HW transporter" && !v.trim()
          ? "Enter the manifest / transport record no. (Process Manual: retain all hazardous waste records)."
          : all.category === "Special" && !v.trim()
            ? "Enter the label or code assigned to the hazardous/special waste (Process Manual step D)."
            : "",
    },
    { key: "recordedBy", label: "Recorded by", type: "text", hint: "Utility personnel under the WMPC Campus Coordinator (II.7)." },
    { key: "remarks", label: "Remarks", type: "textarea", wide: true },
  ];

  return (
    <div className="space-y-4">
      <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900 ring-1 ring-brand-100">
        Policy II.7: utility personnel weigh and record all waste before LGU collection — including waste sold to junk shops, processed into fertilizer, recycled, and stored in the MRF and
        Hazardous Waste Facility — compiled monthly and quarterly for UI GreenMetric, the SMR and the QMR.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Select value={String(year)} onChange={(e) => setYear(Number(e.target.value))} className="w-28" aria-label="Year">
          {years.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </Select>
        <Select value={String(quarter)} onChange={(e) => setQuarter(Number(e.target.value) as 0 | 1 | 2 | 3 | 4)} className="w-40" aria-label="Quarter">
          <option value="0">Whole year</option>
          {[1, 2, 3, 4].map((q) => (
            <option key={q} value={q}>
              Quarter {q}
            </option>
          ))}
        </Select>
        <Select value={campus} onChange={(e) => setCampus(e.target.value)} className="w-56" aria-label="Campus">
          <option value="">All campuses</option>
          {Array.from(new Set(data.waste_dispositions.map((r) => r.campus))).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <div className="ml-auto">
          <ReportActions spec={wasteDispositionReport(data, settings, { year, quarter, campus, generatedBy: user?.fullName })} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Recorded" value={`${formatNumber(total)} kg`} hint={`${rows.length} entries`} icon={<Scale />} />
        <StatCard label="Sold / composted / recycled" value={formatPercent(diversionShare(rows))} hint="Computed share of recorded waste" icon={<Recycle />} tone="success" />
        <StatCard label="Collected by LGU" value={`${formatNumber(sum(rows.filter((r) => r.disposition === "Collected by LGU").map((r) => r.quantityKg)))} kg`} icon={<Truck />} tone="neutral" />
        <StatCard label="Special waste stored/transported" value={`${formatNumber(sum(rows.filter((r) => r.category === "Special").map((r) => r.quantityKg)))} kg`} icon={<Scale />} tone="warning" />
      </div>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Recorded against the Waste Disposal process</CardTitle>
            <CardDescription>Each category's prescribed route from the Process Manual; quantities recorded on another route are shown separately.</CardDescription>
          </div>
        </CardHeader>
        <div className="grid gap-px bg-slate-100 sm:grid-cols-2 xl:grid-cols-4">
          {PM_BRANCHES.map((b) => {
            const inCat = rows.filter((r) => r.category === b.category);
            const on = sum(inCat.filter((r) => b.dispositions.includes(r.disposition)).map((r) => r.quantityKg));
            const off = sum(inCat.map((r) => r.quantityKg)) - on;
            return (
              <div key={b.key} className="bg-white p-4 text-sm">
                <p className="text-xs font-semibold text-slate-500">
                  Route {b.key} · {b.label}
                </p>
                <p className="mt-1 text-lg font-semibold text-ink tabular">{formatNumber(on)} kg</p>
                <p className="text-xs text-slate-500">→ {b.dispositions.join(" / ")}</p>
                {off > 0 ? <p className="mt-1 text-xs font-medium text-amber-700">{formatNumber(off)} kg recorded on another route</p> : null}
              </div>
            );
          })}
        </div>
      </Card>
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="By disposition" table={{ columns: ["Disposition", "kg"], rows: DISPOSITION_TYPES.map((d) => [d, sum(rows.filter((r) => r.disposition === d).map((r) => r.quantityKg))]) }}>
          <BarList items={DISPOSITION_TYPES.map((d) => ({ label: d, value: sum(rows.filter((r) => r.disposition === d).map((r) => r.quantityKg)) })).filter((x) => x.value > 0)} unit="kg" />
        </ChartCard>
        <ChartCard title="By category" table={{ columns: ["Category", "kg"], rows: POLICY_WASTE_CATEGORIES.map((c) => [c.label, sum(rows.filter((r) => r.category === c.key).map((r) => r.quantityKg))]) }}>
          <BarList items={POLICY_WASTE_CATEGORIES.map((c) => ({ label: c.label, value: sum(rows.filter((r) => r.category === c.key).map((r) => r.quantityKg)), color: c.color }))} unit="kg" />
        </ChartCard>
      </div>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Entries</CardTitle>
            <CardDescription>Weighed waste and where it went.</CardDescription>
          </div>
          <div className="flex gap-2">
            <div className="relative w-56">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-slate-400" />
              <Input placeholder="Search entries…" value={t.query} onChange={(e) => t.setQuery(e.target.value)} className="pl-8" aria-label="Search disposition entries" />
            </div>
            {can("create") ? (
              <Button onClick={() => setDialog({ r: null })}>
                <Plus /> Record
              </Button>
            ) : null}
          </div>
        </CardHeader>
        {t.filtered.length === 0 ? (
          <EmptyState title="No entries for this period" />
        ) : (
          <TableWrap>
            <Table>
              <THead>
                <TR>
                  <SortTH label="Date" sortKey="date" sort={t.sort} onSort={t.onSort} />
                  <TH>Category</TH>
                  <SortTH label="Disposition" sortKey="disposition" sort={t.sort} onSort={t.onSort} />
                  <SortTH label="kg" sortKey="kg" sort={t.sort} onSort={t.onSort} className="text-right" />
                  <TH>Reference</TH>
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <TBody>
                {t.rows.map((r) => (
                  <TR key={r.id}>
                    <TD className="whitespace-nowrap">
                      {formatDate(r.dispositionDate)}
                      <p className="text-xs text-slate-500">{r.campus}</p>
                    </TD>
                    <TD>
                      <span className="mr-1.5 inline-block size-2.5 rounded-sm align-middle" style={{ background: POLICY_WASTE_CATEGORIES.find((c) => c.key === r.category)?.color }} aria-hidden />
                      {r.category} <SampleBadge show={!!r.isSample} />
                    </TD>
                    <TD>{r.disposition}</TD>
                    <TD className="text-right font-medium tabular">{formatNumber(r.quantityKg)}</TD>
                    <TD className="text-xs">
                      {r.reference || "—"}
                      {r.recordedBy ? <p className="text-slate-500">{r.recordedBy}</p> : null}
                    </TD>
                    <TD className="text-right">
                      <div className="flex justify-end gap-1">
                        {can("edit") ? (
                          <Button size="iconSm" variant="ghost" onClick={() => setDialog({ r })} aria-label="Edit entry">
                            <Pencil />
                          </Button>
                        ) : null}
                        {can("delete") ? (
                          <Button
                            size="iconSm"
                            variant="ghost"
                            className="hover:text-red-600"
                            aria-label="Delete entry"
                            onClick={async () => {
                              if (await confirm({ title: "Delete disposition entry?", destructive: true, confirmLabel: "Delete" })) {
                                await remove("waste_dispositions", r.id, { audit: "Deleted waste disposition entry" });
                                toast.success("Entry deleted");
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
      </Card>
      {dialog ? (
        <RecordFormDialog
          open
          size="md"
          onClose={() => setDialog(null)}
          title={dialog.r ? "Edit disposition entry" : "Record weighed waste"}
          fields={fields}
          initial={dialog.r ? toStringValues(dialog.r, KEYS) : { ...Object.fromEntries(KEYS.map((k) => [k, ""])), dispositionDate: todayStr(), recordedBy: user?.fullName ?? "" }}
          onSubmit={async (v) => {
            const rec = formRecord<Omit<WasteDisposition, "id" | "createdAt" | "updatedAt">>(v, {
              category: v.category as WasteDisposition["category"],
              disposition: v.disposition as WasteDisposition["disposition"],
              quantityKg: Number(v.quantityKg),
            });
            if (dialog.r) await update("waste_dispositions", dialog.r.id, rec, { audit: `Updated waste disposition entry (${v.quantityKg} kg)` });
            else await create("waste_dispositions", rec, { audit: `Recorded ${v.quantityKg} kg ${v.category} — ${v.disposition}` });
            toast.success("Entry saved");
          }}
        />
      ) : null}
    </div>
  );
}
