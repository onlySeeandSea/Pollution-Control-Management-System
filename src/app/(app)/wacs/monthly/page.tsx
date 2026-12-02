"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileSpreadsheet, FileUp, RotateCcw, Save } from "lucide-react";
import { BarList, ChartCard, ColumnChart } from "@/components/charts/charts";
import { PageHeader } from "@/components/layout/page-header";
import { ReportActions } from "@/components/shared/report-view";
import { SampleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useFeedback } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/input";
import { useAuth } from "@/lib/auth/auth-provider";
import { useData } from "@/lib/data/data-provider";
import { downloadBlob, stamp } from "@/lib/export/download";
import { parseClassificationSheet, readWorkbook, wasteClassificationSheet } from "@/lib/export/wacs-xlsx";
import { buildXlsx } from "@/lib/export/xlsx";
import { MONTHS, WC_CLASSIFICATIONS } from "@/lib/reference/wacs-form";
import { wasteGenerationReport } from "@/lib/reports";
import type { WasteGenerationLog } from "@/lib/types";
import { cn, formatNumber, sum } from "@/lib/utils";

const key = (b: string, c: string, m: number) => `${b}|${c}|${m}`;

function cellErr(v: string) {
  const t = v.trim();
  if (!t) return "";
  const n = Number(t);
  return !isFinite(n) ? "Not a number" : n < 0 ? "Must be ≥ 0" : "";
}

export default function MonthlyPage() {
  const { data, settings, create, update, remove, log } = useData();
  const { can, user } = useAuth();
  const { toast, confirm } = useFeedback();
  const fileRef = useRef<HTMLInputElement>(null);
  const years = useMemo(() => Array.from(new Set([...data.waste_generation_logs.map((l) => l.year), new Date().getFullYear()])).sort((a, b) => b - a), [data.waste_generation_logs]);
  const campusesWithData = useMemo(() => Array.from(new Set(data.waste_generation_logs.map((l) => l.campus))), [data.waste_generation_logs]);
  const campusOptions = useMemo(() => Array.from(new Set([...settings.campuses, ...campusesWithData])), [settings.campuses, campusesWithData]);
  const initialYear = useMemo(() => [...data.waste_generation_logs].sort((a, b) => b.year - a.year)[0]?.year ?? new Date().getFullYear(), [data.waste_generation_logs]);
  const [year, setYear] = useState(initialYear);
  const [campus, setCampus] = useState(() => data.waste_generation_logs.find((l) => l.year === initialYear)?.campus ?? settings.campuses[0] ?? "");
  const [onlyWithData, setOnlyWithData] = useState(false);
  const [newYear, setNewYear] = useState("");
  const [extraBuilding, setExtraBuilding] = useState("");
  const [extraBuildings, setExtraBuildings] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const logs = useMemo(() => data.waste_generation_logs.filter((l) => l.year === year && l.campus === campus), [data.waste_generation_logs, year, campus]);
  const original = useMemo(() => {
    const m = new Map<string, WasteGenerationLog>();
    for (const l of logs) m.set(key(l.building, l.classification, l.month), l);
    return m;
  }, [logs]);
  const [grid, setGrid] = useState<Record<string, string>>({});
  const resetGrid = () => {
    const g: Record<string, string> = {};
    for (const [k, l] of original) g[k] = l.amountKg === null ? "" : String(l.amountKg);
    setGrid(g);
  };
  useEffect(resetGrid, [original]); // eslint-disable-line react-hooks/exhaustive-deps

  const changes = useMemo(() => {
    const out: { k: string; value: string; existing?: WasteGenerationLog }[] = [];
    const keys = new Set([...Object.keys(grid), ...original.keys()]);
    for (const k of keys) {
      const v = (grid[k] ?? "").trim();
      const ex = original.get(k);
      const before = ex ? (ex.amountKg === null ? "" : String(ex.amountKg)) : "";
      if (v !== before && !(v !== "" && before !== "" && Number(v) === Number(before))) out.push({ k, value: v, existing: ex });
    }
    return out;
  }, [grid, original]);
  const invalid = Object.entries(grid).filter(([, v]) => cellErr(v));

  const buildingsWithData = Array.from(new Set(logs.map((l) => l.building)));
  const buildingsInGrid = Array.from(new Set(Object.keys(grid).filter((k) => (grid[k] ?? "").trim() !== "").map((k) => k.split("|")[0])));
  const buildings = (onlyWithData ? [] : settings.buildings)
    .concat(buildingsWithData, buildingsInGrid, extraBuildings)
    .filter((b, i, arr) => b && arr.indexOf(b) === i);

  const num = (k: string) => {
    const v = grid[k];
    return v && !cellErr(v) ? Number(v) : 0;
  };
  const monthTotals = MONTHS.map((_, m) => sum(buildings.flatMap((b) => WC_CLASSIFICATIONS.map((c) => num(key(b, c.name, m + 1))))));
  const classSeries = WC_CLASSIFICATIONS.map((c) => ({ name: c.name, color: c.color, values: MONTHS.map((_, m) => sum(buildings.map((b) => num(key(b, c.name, m + 1))))) }));
  const byBuilding = buildings.map((b) => ({ label: b, value: sum(WC_CLASSIFICATIONS.flatMap((c) => MONTHS.map((_, m) => num(key(b, c.name, m + 1))))) })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
  const anySample = logs.some((l) => l.isSample);
  const fromReference = logs.some((l) => l.source.startsWith("WACS -standardized"));

  async function switchTo(next: () => void) {
    if (changes.length && !(await confirm({ title: "Discard unsaved changes?", description: `${changes.length} cell(s) changed.`, confirmLabel: "Discard", destructive: true }))) return;
    next();
  }

  async function save() {
    if (invalid.length) return toast.warning("Fix invalid amounts", `${invalid.length} cell(s) are not valid non-negative numbers.`);
    if (!changes.length) return;
    setBusy(true);
    try {
      for (const ch of changes) {
        const [building, classification, m] = ch.k.split("|");
        if (ch.value === "") {
          if (ch.existing) await remove("waste_generation_logs", ch.existing.id, { audit: false });
        } else if (ch.existing) {
          await update("waste_generation_logs", ch.existing.id, { amountKg: Number(ch.value), source: ch.existing.source || "Entered in system" }, { audit: false });
        } else {
          await create("waste_generation_logs", { year, campus, building, classification, month: Number(m), amountKg: Number(ch.value), source: "Entered in system", remarks: "" }, { audit: false });
        }
      }
      await log("update", "waste_generation_logs", "", `Saved ${changes.length} monthly waste classification value(s) — ${campus}, ${year}`);
      toast.success("Monthly log saved", `${changes.length} cell(s) updated`);
    } catch (e) {
      toast.error("Save failed", e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function importFile(f: File) {
    try {
      const { rows, warnings } = parseClassificationSheet(await readWorkbook(f));
      if (!rows.length) return toast.warning("No values found", "The WASTE CLASSIFICATION sheet has no amounts.");
      setGrid((g) => {
        const next = { ...g };
        for (const r of rows) next[key(r.building, r.classification, r.month)] = r.amountKg === null ? "" : String(r.amountKg);
        return next;
      });
      toast.success("Values loaded into the grid", `${rows.length} amounts for ${campus}, ${year}. Review, then Save.${warnings.length ? ` ${warnings.length} warning(s).` : ""}`);
    } catch (e) {
      toast.error("Import failed", e instanceof Error ? e.message : String(e));
    }
  }

  const spec = wasteGenerationReport(data, settings, { year, campus, generatedBy: user?.fullName });
  const editable = can("edit");

  return (
    <div>
      <PageHeader
        title="Monthly Waste Classification Log"
        description="Digital version of the “WASTE CLASSIFICATION” sheet: amount (kg) per office building and waste classification for each month."
        breadcrumbs={[{ label: "WACS Management", href: "/wacs" }, { label: "Monthly log" }]}
        actions={<ReportActions spec={spec} />}
      />

      <Card className="mb-4">
        <CardHeader className="border-b-0">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <Select value={String(year)} onChange={(e) => switchTo(() => setYear(Number(e.target.value)))} className="w-28" aria-label="Year">
              {years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </Select>
            <div className="flex items-center gap-1">
              <Input value={newYear} onChange={(e) => setNewYear(e.target.value)} placeholder="Add year" className="w-28" aria-label="New year" inputMode="numeric" />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const y = Number(newYear);
                  if (!Number.isInteger(y) || y < 2000 || y > 2100) return toast.warning("Enter a year between 2000 and 2100");
                  switchTo(() => {
                    setYear(y);
                    setNewYear("");
                  });
                }}
              >
                Go
              </Button>
            </div>
            <Select value={campus} onChange={(e) => switchTo(() => setCampus(e.target.value))} className="w-full sm:w-72" aria-label="Campus">
              {campusOptions.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={onlyWithData} onChange={(e) => setOnlyWithData(e.target.checked)} className="size-4 accent-brand-700" /> Only buildings with data
            </label>
            {anySample ? <SampleBadge /> : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={async () => {
                const blob = await buildXlsx([wasteClassificationSheet(logs, settings.buildings, `Waste Classification — ${campus} — ${year}`)]);
                downloadBlob(blob, `Waste-Classification-${year}-${stamp()}.xlsx`);
                await log("export", "waste_generation_logs", "", `Exported waste classification log ${campus} ${year}`);
                toast.success("Excel exported", "Original WASTE CLASSIFICATION layout");
              }}
            >
              <FileSpreadsheet /> Export
            </Button>
            {editable ? (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".xlsx"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void importFile(f);
                    e.target.value = "";
                  }}
                />
                <Button variant="outline" onClick={() => fileRef.current?.click()}>
                  <FileUp /> Import Excel
                </Button>
              </>
            ) : null}
          </div>
        </CardHeader>
        {fromReference ? (
          <p className="mx-5 mb-4 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-900 ring-1 ring-amber-200">
            These values were transcribed from the reference workbook (“WACS -standardized form.xlsx”). The workbook does not state the year or campus; they are stored under {year} (assumed) and
            “{campus}”. Verify before official use.
          </p>
        ) : null}
      </Card>

      <Card className="mb-4 overflow-hidden">
        <div className="max-h-[70vh] overflow-auto">
          <table className="w-full min-w-[1100px] border-collapse text-sm">
            <thead className="sticky top-0 z-20 bg-brand-700 text-xs text-white">
              <tr>
                <th className="sticky left-0 z-30 w-44 bg-brand-700 px-3 py-2 text-left font-semibold">Office Building</th>
                <th className="sticky left-44 z-30 w-36 bg-brand-700 px-3 py-2 text-left font-semibold">Waste Classification</th>
                {MONTHS.map((m) => (
                  <th key={m} className="px-1 py-2 text-center font-semibold">
                    {m.slice(0, 3)}
                    <span className="block text-[10px] font-normal text-brand-100">kg</span>
                  </th>
                ))}
                <th className="px-3 py-2 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {buildings.map((b) =>
                WC_CLASSIFICATIONS.map((c, ci) => {
                  const rowTotal = sum(MONTHS.map((_, m) => num(key(b, c.name, m + 1))));
                  return (
                    <tr key={b + c.name} className={cn(ci === 0 && "border-t-2 border-slate-200")}>
                      {ci === 0 ? (
                        <td rowSpan={5} className="sticky left-0 z-10 border-r border-slate-200 bg-white px-3 py-1.5 align-top font-medium text-ink">
                          {b}
                        </td>
                      ) : null}
                      <td className="sticky left-44 z-10 border-r border-slate-100 bg-white px-3 py-1 text-xs text-slate-600">
                        <span className="mr-1.5 inline-block size-2 rounded-sm" style={{ background: c.color }} aria-hidden />
                        {c.name}
                      </td>
                      {MONTHS.map((m, mi) => {
                        const k = key(b, c.name, mi + 1);
                        const v = grid[k] ?? "";
                        const err = cellErr(v);
                        const changed = changes.some((x) => x.k === k);
                        return (
                          <td key={m} className="px-0.5 py-0.5">
                            <input
                              value={v}
                              readOnly={!editable}
                              inputMode="decimal"
                              aria-label={`${b}, ${c.name}, ${m} (kg)`}
                              aria-invalid={!!err}
                              title={err || undefined}
                              onChange={(e) => setGrid((g) => ({ ...g, [k]: e.target.value }))}
                              className={cn(
                                "h-7 w-full min-w-14 rounded border px-1.5 text-right text-xs tabular focus:outline-none focus:ring-2 focus:ring-brand-500/25",
                                err ? "border-red-500 bg-red-50" : changed ? "border-gold-400 bg-gold-50" : "border-transparent hover:border-slate-300 focus:border-brand-500",
                                !editable && "cursor-default",
                              )}
                            />
                          </td>
                        );
                      })}
                      <td className="px-3 py-1 text-right text-xs font-medium tabular">{rowTotal ? formatNumber(rowTotal) : "—"}</td>
                    </tr>
                  );
                }),
              )}
              <tr className="sticky bottom-0 border-t-2 border-gold-400 bg-gold-100 font-semibold">
                <td className="sticky left-0 z-10 bg-gold-100 px-3 py-2" colSpan={2}>
                  TOTAL
                </td>
                {monthTotals.map((t, i) => (
                  <td key={i} className="px-1 py-2 text-center text-xs tabular">
                    {t ? formatNumber(t) : "—"}
                  </td>
                ))}
                <td className="px-3 py-2 text-right tabular">{formatNumber(sum(monthTotals))}</td>
              </tr>
            </tbody>
          </table>
        </div>
        {editable ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3">
            <div className="flex items-center gap-2">
              <Input value={extraBuilding} onChange={(e) => setExtraBuilding(e.target.value)} placeholder="Add a building row" className="w-56" aria-label="Building name" />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const b = extraBuilding.trim();
                  if (!b) return;
                  setExtraBuildings((x) => [...x, b]);
                  setExtraBuilding("");
                }}
              >
                Add row
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-500">{changes.length ? `${changes.length} unsaved change(s)` : "No unsaved changes"}</span>
              <Button variant="ghost" onClick={resetGrid} disabled={!changes.length}>
                <RotateCcw /> Revert
              </Button>
              <Button onClick={save} loading={busy} disabled={!changes.length}>
                <Save /> Save
              </Button>
            </div>
          </div>
        ) : null}
      </Card>

      <div className="grid gap-4 xl:grid-cols-3">
        <ChartCard className="xl:col-span-2" title={`Monthly totals — ${campus}, ${year}`} description="Stacked by waste classification (kg)" table={{ columns: ["Month", ...WC_CLASSIFICATIONS.map((c) => c.name), "Total"], rows: MONTHS.map((m, i) => [m, ...classSeries.map((s) => s.values[i]), monthTotals[i]]) }}>
          <ColumnChart categories={MONTHS.map((m) => m.slice(0, 3))} series={classSeries} unit="kg" ariaLabel="Monthly waste totals by classification" />
        </ChartCard>
        <ChartCard title="By building" description="Year total (kg)" table={{ columns: ["Building", "kg"], rows: byBuilding.map((b) => [b.label, b.value]) }}>
          {byBuilding.length ? <BarList items={byBuilding} unit="kg" /> : <p className="py-6 text-center text-sm text-slate-500">No amounts recorded.</p>}
        </ChartCard>
      </div>
    </div>
  );
}
