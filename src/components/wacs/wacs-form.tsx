"use client";

import { Fragment, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChevronLeft, ChevronRight, FileUp, Save, Send } from "lucide-react";
import { BarList } from "@/components/charts/charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFeedback } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { computeWacs, wacsCategoryTotals } from "@/lib/analytics";
import { useData } from "@/lib/data/data-provider";
import { parseWacsSheet, readWorkbook } from "@/lib/export/wacs-xlsx";
import { WACS_CATEGORIES, WACS_DAYS, WACS_ROWS, type WacsCategoryCode } from "@/lib/reference/wacs-form";
import type { WacsEntry, WacsStudy } from "@/lib/types";
import { cn, formatNumber, formatPercent, parseDate, toDateInput } from "@/lib/utils";

type Cells = Record<string, string[]>; // itemCode → 5 day strings
type Step = "details" | WacsCategoryCode | "review";

const ITEMS = WACS_ROWS.filter((r) => r.kind === "item");

function entriesToCells(entries: Pick<WacsEntry, "itemCode" | "days">[]): Cells {
  const cells: Cells = {};
  for (const it of ITEMS) cells[it.code] = ["", "", "", "", ""];
  for (const e of entries) if (cells[e.itemCode]) cells[e.itemCode] = e.days.map((d) => (typeof d === "number" ? String(d) : ""));
  return cells;
}

function cellError(v: string): string {
  const t = v.trim();
  if (!t) return "";
  const n = Number(t);
  if (!isFinite(n)) return "Not a number";
  if (n < 0) return "Must be ≥ 0";
  if (n > 100000) return "Value too large";
  return "";
}

function addDays(date: string, n: number): string {
  const d = parseDate(date);
  if (!d) return "";
  d.setDate(d.getDate() + n);
  return toDateInput(d);
}

export function WacsStudyForm({ study, entries }: { study?: WacsStudy; entries?: WacsEntry[] }) {
  const { settings, create, update, createMany, removeMany, data } = useData();
  const { toast, confirm } = useFeedback();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("details");
  const [header, setHeader] = useState({
    title: study?.title ?? "",
    campus: study?.campus ?? "",
    building: study?.building ?? "",
    startDate: study?.startDate ?? "",
    dayDates: study?.dayDates?.length === 5 ? [...study.dayDates] : ["", "", "", "", ""],
    conductedBy: study?.conductedBy ?? "",
    remarks: study?.remarks ?? "",
  });
  const [cells, setCells] = useState<Cells>(() => entriesToCells(entries ?? []));
  const [specify, setSpecify] = useState<Record<string, string>>(() => Object.fromEntries((entries ?? []).filter((e) => e.specify).map((e) => [e.itemCode, e.specify])));
  const [headerErrors, setHeaderErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"" | "draft" | "submit">("");

  const parsedEntries = useMemo(
    () =>
      ITEMS.map((it) => ({
        itemCode: it.code,
        days: cells[it.code].map((v) => (v.trim() === "" || cellError(v) ? null : Number(v))),
        specify: specify[it.code] ?? "",
      })),
    [cells, specify],
  );
  const computed = useMemo(() => computeWacs(parsedEntries), [parsedEntries]);
  const byCode = useMemo(() => new Map(computed.map((c) => [c.row.code, c])), [computed]);
  const cats = wacsCategoryTotals(computed);
  const grand = byCode.get("GRAND_TOTAL")?.total ?? 0;
  const invalidCells = ITEMS.flatMap((it) => cells[it.code].map((v, i) => ({ it, i, err: cellError(v) })).filter((x) => x.err));
  const dayFilled = WACS_DAYS.map((_, i) => parsedEntries.some((e) => e.days[i] !== null));
  const missingSpecify = ITEMS.filter((it) => it.specify && cells[it.code].some((v) => Number(v) > 0) && !specify[it.code]?.trim());

  const steps: { value: Step; label: string }[] = [
    { value: "details", label: "Study details" },
    ...WACS_CATEGORIES.map((c) => ({ value: c.code as Step, label: c.label })),
    { value: "review", label: "Review & submit" },
  ];
  const stepIndex = steps.findIndex((s) => s.value === step);

  function validateHeader(): boolean {
    const e: Record<string, string> = {};
    if (!header.title.trim()) e.title = "Title is required.";
    if (!header.campus) e.campus = "Campus is required.";
    if (!header.startDate) e.startDate = "Start date (Day 1) is required.";
    header.dayDates.forEach((d, i) => {
      if (d && header.startDate && d < header.startDate) e[`day${i}`] = "Before the start date.";
    });
    setHeaderErrors(e);
    return Object.keys(e).length === 0;
  }

  function setCell(code: string, day: number, value: string) {
    setCells((c) => ({ ...c, [code]: c[code].map((v, i) => (i === day ? value : v)) }));
  }

  async function importExcel(file: File) {
    try {
      const sheets = await readWorkbook(file);
      const res = parseWacsSheet(sheets);
      const filled = res.entries.filter((e) => e.days.some((d) => d !== null)).length;
      if (filled && Object.values(cells).some((d) => d.some((v) => v.trim()))) {
        const ok = await confirm({ title: "Replace entered weights?", description: `The workbook has values for ${filled} sub-categories. Current entries will be replaced.`, confirmLabel: "Replace" });
        if (!ok) return;
      }
      setCells(entriesToCells(res.entries));
      setSpecify(Object.fromEntries(res.entries.filter((e) => e.specify).map((e) => [e.itemCode, e.specify])));
      if (!header.building && res.building) setHeader((h) => ({ ...h, building: res.building }));
      toast.success("Workbook imported", `${res.matchedItems} sub-categories matched; ${filled} with weights.${res.warnings.length ? " " + res.warnings.join(" ") : ""}`);
    } catch (e) {
      toast.error("Import failed", e instanceof Error ? e.message : String(e));
    }
  }

  async function save(submit: boolean) {
    if (!validateHeader()) {
      setStep("details");
      toast.warning("Complete the study details", "Title, campus and start date are required.");
      return;
    }
    if (invalidCells.length) {
      toast.warning("Fix invalid weights", `${invalidCells.length} cell(s) are not valid non-negative numbers (first: ${invalidCells[0].it.label}, Day ${invalidCells[0].i + 1}).`);
      setStep(invalidCells[0].it.category);
      return;
    }
    if (submit) {
      const missingDays = dayFilled.map((f, i) => (f ? null : i + 1)).filter(Boolean);
      if (missingDays.length) {
        toast.warning("Cannot submit an incomplete study", `No weights recorded for Day ${missingDays.join(", ")}. Save as draft, or enter 0 where nothing was collected.`);
        setStep("review");
        return;
      }
      if (missingSpecify.length) {
        toast.warning('Specify the "Others" items', missingSpecify.map((m) => WACS_CATEGORIES.find((c) => c.code === m.category)?.label).join(", "));
        setStep(missingSpecify[0].category);
        return;
      }
    }
    setBusy(submit ? "submit" : "draft");
    try {
      const fields = {
        title: header.title.trim(),
        campus: header.campus,
        building: header.building.trim(),
        startDate: header.startDate,
        dayDates: header.dayDates,
        conductedBy: header.conductedBy.trim(),
        remarks: header.remarks,
        status: (submit ? "Submitted" : study?.status ?? "Draft") as WacsStudy["status"],
        submittedAt: submit ? new Date().toISOString() : study?.submittedAt ?? "",
      };
      let id = study?.id;
      if (study) await update("wacs_studies", study.id, fields, { audit: `${submit ? "Submitted" : "Saved"} WACS study "${fields.title}"` });
      else {
        const s = await create("wacs_studies", fields, { audit: `Created WACS study "${fields.title}"${submit ? " (submitted)" : " (draft)"}` });
        id = s.id;
      }
      const existing = data.wacs_entries.filter((e) => e.studyId === id).map((e) => e.id);
      await removeMany("wacs_entries", existing, { audit: false });
      const rows = parsedEntries.filter((e) => e.days.some((d) => d !== null) || e.specify.trim());
      await createMany(
        "wacs_entries",
        rows.map((e) => ({ studyId: id as string, itemCode: e.itemCode, days: e.days, specify: e.specify.trim() })),
        { audit: false },
      );
      toast.success(submit ? "WACS study submitted" : "Draft saved", `${rows.length} sub-categories with data · total ${formatNumber(grand)} kg`);
      router.push(`/wacs/${id}`);
    } catch (e) {
      toast.error("Could not save the study", e instanceof Error ? e.message : String(e));
    } finally {
      setBusy("");
    }
  }

  const catCode = WACS_CATEGORIES.some((c) => c.code === step) ? (step as WacsCategoryCode) : null;

  return (
    <div className="space-y-4">
      <Card>
        <div className="overflow-x-auto">
          <ol className="flex min-w-max">
            {steps.map((s, i) => {
              const done = i < stepIndex;
              const cat = WACS_CATEGORIES.find((c) => c.code === s.value);
              const total = cat ? cats.find((c) => c.code === cat.code)?.total ?? 0 : null;
              return (
                <li key={s.value} className="flex-1">
                  <button
                    type="button"
                    onClick={() => setStep(s.value)}
                    className={cn(
                      "flex h-full w-full items-start gap-2 border-b-2 px-3 py-3 text-left text-xs transition-colors cursor-pointer",
                      s.value === step ? "border-brand-700 bg-brand-50/60" : "border-transparent hover:bg-slate-50",
                    )}
                    aria-current={s.value === step ? "step" : undefined}
                  >
                    <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold", s.value === step ? "bg-brand-700 text-white" : done ? "bg-brand-100 text-brand-800" : "bg-slate-100 text-slate-600")}>
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className={cn("block max-w-40 font-medium leading-tight", s.value === step ? "text-brand-900" : "text-slate-700")}>{s.label}</span>
                      {total !== null ? <span className="block text-slate-500 tabular">{formatNumber(total)} kg</span> : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </Card>

      {step === "details" ? (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Study details</CardTitle>
              <CardDescription>The WACS sheet records a 5-day weighing (Day 1 … DAY 5) per sub-category. Column “Building” in the standardized form holds the location and date.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Study title" htmlFor="w-title" required error={headerErrors.title} className="sm:col-span-2">
              <Input id="w-title" value={header.title} onChange={(e) => setHeader((h) => ({ ...h, title: e.target.value }))} placeholder="e.g. WACS — Lingayen Campus, 1st Quarter 2028" aria-invalid={!!headerErrors.title} />
            </Field>
            <Field label="Campus" htmlFor="w-campus" required error={headerErrors.campus}>
              <Select id="w-campus" value={header.campus} onChange={(e) => setHeader((h) => ({ ...h, campus: e.target.value }))} aria-invalid={!!headerErrors.campus}>
                <option value="">Choose…</option>
                {settings.campuses.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </Field>
            <Field label="Building / location" htmlFor="w-building" hint="“Building” column of the standardized form.">
              <Input id="w-building" list="w-buildings" value={header.building} onChange={(e) => setHeader((h) => ({ ...h, building: e.target.value }))} />
              <datalist id="w-buildings">
                {settings.buildings.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </Field>
            <Field label="Start date (Day 1)" htmlFor="w-start" required error={headerErrors.startDate}>
              <Input
                id="w-start"
                type="date"
                value={header.startDate}
                aria-invalid={!!headerErrors.startDate}
                onChange={(e) => {
                  const v = e.target.value;
                  setHeader((h) => ({ ...h, startDate: v, dayDates: h.dayDates.every((d) => !d) || h.dayDates[0] === h.startDate ? [0, 1, 2, 3, 4].map((n) => addDays(v, n)) : h.dayDates }));
                }}
              />
            </Field>
            <Field label="Conducted by" htmlFor="w-by">
              <Input id="w-by" value={header.conductedBy} onChange={(e) => setHeader((h) => ({ ...h, conductedBy: e.target.value }))} placeholder="Team / personnel" />
            </Field>
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-sm font-medium text-slate-700">Sampling dates</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {WACS_DAYS.map((d, i) => (
                  <Field key={d} label={<span className="text-xs text-slate-500">{d}</span>} htmlFor={`w-day${i}`} error={headerErrors[`day${i}`]}>
                    <Input
                      id={`w-day${i}`}
                      type="date"
                      value={header.dayDates[i]}
                      onChange={(e) => setHeader((h) => ({ ...h, dayDates: h.dayDates.map((x, j) => (j === i ? e.target.value : x)) }))}
                    />
                  </Field>
                ))}
              </div>
            </div>
            <Field label="Remarks" htmlFor="w-remarks" className="sm:col-span-2">
              <Textarea id="w-remarks" value={header.remarks} onChange={(e) => setHeader((h) => ({ ...h, remarks: e.target.value }))} />
            </Field>
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 sm:col-span-2">
              <FileUp className="size-5 text-brand-600" />
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-medium text-ink">Import weights from Excel</p>
                <p className="text-xs text-slate-500">Reads the “WACS” sheet of a workbook in the standardized format (Day 1–DAY 5 columns F–J).</p>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void importExcel(f);
                  e.target.value = "";
                }}
              />
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                Choose .xlsx
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {catCode ? (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{WACS_CATEGORIES.find((c) => c.code === catCode)?.label}</CardTitle>
              <CardDescription>Weight in kilograms. Leave blank if not weighed; enter 0 if none was collected. Totals and sub-totals are computed.</CardDescription>
            </div>
            <Badge variant="brand" className="text-sm">
              Sub-total {formatNumber(byCode.get(`${catCode}_SUBTOTAL`)?.total ?? 0)} kg
            </Badge>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="sticky left-0 z-10 w-[34%] bg-slate-50 px-3 py-2 text-left font-semibold">Sub-Category</th>
                  {WACS_DAYS.map((d, i) => (
                    <th key={d} className="px-2 py-2 text-center font-semibold">
                      {d}
                      {header.dayDates[i] ? <span className="block font-normal normal-case text-slate-400">{header.dayDates[i].slice(5)}</span> : null}
                    </th>
                  ))}
                  <th className="px-3 py-2 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {WACS_ROWS.filter((r) => r.category === catCode).map((r) => {
                  const c = byCode.get(r.code);
                  if (r.kind === "group")
                    return (
                      <tr key={r.code} className="bg-brand-50/70">
                        <td colSpan={7} className="sticky left-0 px-3 py-1.5 text-xs font-semibold tracking-wide text-brand-900">
                          {r.label}
                        </td>
                      </tr>
                    );
                  if (r.kind !== "item")
                    return (
                      <tr key={r.code} className={r.kind === "subtotal" ? "bg-gold-50 font-semibold" : "bg-slate-50 font-medium"}>
                        <td className={cn("sticky left-0 px-3 py-2", r.kind === "subtotal" ? "bg-gold-50" : "bg-slate-50", r.group && "pl-6")}>{r.label}</td>
                        {c?.days.map((d, i) => (
                          <td key={i} className="px-2 py-2 text-center tabular">
                            {d === null ? "—" : formatNumber(d)}
                          </td>
                        ))}
                        <td className="px-3 py-2 text-right tabular">{formatNumber(c?.total ?? 0)}</td>
                      </tr>
                    );
                  return (
                    <Fragment key={r.code}>
                      <tr className="border-t border-slate-100">
                        <td className={cn("sticky left-0 z-10 bg-white px-3 py-1.5", r.group && "pl-6")}>
                          <span className="text-slate-700">{r.label}</span>
                          {r.specify ? (
                            <Input
                              aria-label={`Specify ${r.label} (${r.category})`}
                              placeholder="Specify…"
                              value={specify[r.code] ?? ""}
                              onChange={(e) => setSpecify((s) => ({ ...s, [r.code]: e.target.value }))}
                              className={cn("mt-1 h-8 text-xs", missingSpecify.includes(r) && "border-amber-400")}
                            />
                          ) : null}
                        </td>
                        {cells[r.code].map((v, i) => {
                          const err = cellError(v);
                          return (
                            <td key={i} className="px-1.5 py-1.5">
                              <input
                                type="text"
                                inputMode="decimal"
                                value={v}
                                aria-label={`${r.label}, ${WACS_DAYS[i]} (kg)`}
                                aria-invalid={!!err}
                                title={err || undefined}
                                onChange={(e) => setCell(r.code, i, e.target.value)}
                                className={cn(
                                  "h-8 w-full min-w-16 rounded-md border px-2 text-right text-sm tabular focus:outline-none focus:ring-2",
                                  err ? "border-red-500 bg-red-50 focus:ring-red-500/20" : "border-slate-300 focus:border-brand-500 focus:ring-brand-500/20",
                                )}
                              />
                            </td>
                          );
                        })}
                        <td className="px-3 py-1.5 text-right font-medium tabular">{formatNumber(c?.total ?? 0)}</td>
                      </tr>
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {step === "review" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Completeness check</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {WACS_DAYS.map((d, i) => (
                <div key={d} className="flex items-center justify-between">
                  <span>
                    {d} {header.dayDates[i] ? <span className="text-slate-500">({header.dayDates[i]})</span> : null}
                  </span>
                  {dayFilled[i] ? <Badge variant="success">Weights recorded</Badge> : <Badge variant="warning">No data</Badge>}
                </div>
              ))}
              <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                <span>Invalid cells</span>
                <Badge variant={invalidCells.length ? "danger" : "success"}>{invalidCells.length}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>“Others (specify)” without description</span>
                <Badge variant={missingSpecify.length ? "warning" : "success"}>{missingSpecify.length}</Badge>
              </div>
              <p className="pt-2 text-xs text-slate-500">Drafts can be saved at any time. Submitting requires data for all five days.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Composition (computed)</CardTitle>
              <span className="text-lg font-semibold tabular">{formatNumber(grand)} kg</span>
            </CardHeader>
            <CardContent>
              <BarList items={cats.map((c) => ({ label: c.label, value: c.total, color: c.color, hint: formatPercent(c.share) }))} unit="kg" />
            </CardContent>
          </Card>
        </div>
      ) : null}

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
        <div className="flex gap-2">
          <Button variant="outline" disabled={stepIndex <= 0} onClick={() => setStep(steps[stepIndex - 1].value)}>
            <ChevronLeft /> Back
          </Button>
          <Button variant="outline" disabled={stepIndex >= steps.length - 1} onClick={() => setStep(steps[stepIndex + 1].value)}>
            Next <ChevronRight />
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden text-sm text-slate-500 sm:inline">
            Total <span className="font-semibold text-ink tabular">{formatNumber(grand)} kg</span>
          </span>
          <Button variant="secondary" onClick={() => save(false)} loading={busy === "draft"} disabled={!!busy}>
            <Save /> {study?.status === "Submitted" ? "Save changes" : "Save draft"}
          </Button>
          {study?.status !== "Submitted" ? (
            <Button onClick={() => save(true)} loading={busy === "submit"} disabled={!!busy}>
              <Send /> Submit
            </Button>
          ) : (
            <Badge variant="success">
              <CheckCircle2 className="size-3" /> Submitted
            </Badge>
          )}
        </div>
      </div>
    </div>
  );
}
