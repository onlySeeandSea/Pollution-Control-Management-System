"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Eye, FileSpreadsheet, FileUp, Pencil, Plus, Recycle, Search, Trash2 } from "lucide-react";
import { BarList, ChartCard, ColumnChart, DonutChart } from "@/components/charts/charts";
import { PageHeader } from "@/components/layout/page-header";
import { DispositionTab } from "@/components/wacs/disposition-tab";
import { ReportActions } from "@/components/shared/report-view";
import { readQueryParam, useTable } from "@/components/shared/use-table";
import { Badge, SampleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { useFeedback } from "@/components/ui/feedback";
import { Field, Input, Select } from "@/components/ui/input";
import { EmptyState, Pagination, StatCard, Tabs } from "@/components/ui/misc";
import { SortTH, Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { computeWacs, wacsCategoryTotals, wacsDaysRecorded } from "@/lib/analytics";
import { useAuth } from "@/lib/auth/auth-provider";
import { useData } from "@/lib/data/data-provider";
import { downloadBlob, stamp } from "@/lib/export/download";
import { parseWacsSheet, readWorkbook, wacsStudySheets } from "@/lib/export/wacs-xlsx";
import { buildXlsx } from "@/lib/export/xlsx";
import { WACS_CATEGORIES, WACS_ROWS } from "@/lib/reference/wacs-form";
import { wacsSummaryReport } from "@/lib/reports";
import type { WacsStudy } from "@/lib/types";
import { formatDate, formatNumber, formatPercent, sum } from "@/lib/utils";

type Tab = "studies" | "analytics" | "disposition";

export default function WacsPage() {
  const { data } = useData();
  const [tab, setTab] = useState<Tab>("studies");
  useEffect(() => {
    const q = readQueryParam("tab");
    if (q === "analytics" || q === "disposition") setTab(q);
  }, []);
  return (
    <div>
      <PageHeader
        title="WACS Management"
        description="Waste Analysis and Characterization Study — the standardized 5-day weighing form and the monthly waste classification log, converted into digital records."
        breadcrumbs={[{ label: "WACS Management" }]}
        actions={
          <Link href="/wacs/monthly" className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium hover:bg-slate-50">
            <CalendarDays className="size-4" /> Monthly classification log
          </Link>
        }
      />
      <Tabs
        className="mb-5"
        value={tab}
        onChange={(t) => {
          setTab(t);
          window.history.replaceState(null, "", t === "studies" ? "/wacs" : `/wacs?tab=${t}`);
        }}
        tabs={[
          { value: "studies", label: "5-day WACS studies", count: data.wacs_studies.length },
          { value: "analytics", label: "Analytics" },
          { value: "disposition", label: "Waste disposition (policy)", count: data.waste_dispositions.length },
        ]}
      />
      {tab === "studies" ? <StudiesTab /> : tab === "analytics" ? <AnalyticsTab /> : <DispositionTab />}
    </div>
  );
}

function studyTotals(studyId: string, entries: ReturnType<typeof useData>["data"]["wacs_entries"]) {
  const e = entries.filter((x) => x.studyId === studyId);
  const comp = computeWacs(e);
  return { total: comp.find((c) => c.row.kind === "grandTotal")?.total ?? 0, days: wacsDaysRecorded(e), cats: wacsCategoryTotals(comp) };
}

function StudiesTab() {
  const { data, settings, remove, log } = useData();
  const { can, user } = useAuth();
  const { toast, confirm } = useFeedback();
  const [campus, setCampus] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [importing, setImporting] = useState(false);
  const list = useMemo(
    () => data.wacs_studies.filter((s) => (!campus || s.campus === campus) && (!status || s.status === status) && (!from || s.startDate >= from) && (!to || s.startDate <= to)),
    [data.wacs_studies, campus, status, from, to],
  );
  const totals = useMemo(() => new Map(data.wacs_studies.map((s) => [s.id, studyTotals(s.id, data.wacs_entries)])), [data.wacs_studies, data.wacs_entries]);
  const t = useTable(list, {
    search: (s) => [s.title, s.campus, s.building, s.conductedBy, s.remarks],
    sorters: { date: (s) => s.startDate, title: (s) => s.title, campus: (s) => s.campus, total: (s) => totals.get(s.id)?.total ?? 0 },
    initialSort: { key: "date", dir: "desc" },
  });
  const campuses = Array.from(new Set(data.wacs_studies.map((s) => s.campus)));
  const spec = wacsSummaryReport(data, settings, { from, to, campus, status, generatedBy: user?.fullName });

  async function exportAll() {
    if (!t.filtered.length) return toast.info("Nothing to export", "No studies match the filters.");
    const sheets = t.filtered.flatMap((s, i) => {
      const [wacs] = wacsStudySheets(s, data.wacs_entries.filter((e) => e.studyId === s.id));
      return [{ ...wacs, name: `WACS ${i + 1} ${s.campus}`.slice(0, 31) }];
    });
    const blob = await buildXlsx(sheets);
    downloadBlob(blob, `WACS-studies-${stamp()}.xlsx`);
    await log("export", "wacs_studies", "", `Exported ${t.filtered.length} WACS studies to Excel`);
    toast.success("Excel exported", `${t.filtered.length} studies, one sheet each in the standardized layout`);
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Studies" value={data.wacs_studies.length} icon={<Recycle />} />
        <StatCard label="Submitted" value={data.wacs_studies.filter((s) => s.status === "Submitted").length} tone="success" icon={<Recycle />} />
        <StatCard label="Drafts" value={data.wacs_studies.filter((s) => s.status === "Draft").length} tone="warning" icon={<Pencil />} />
        <StatCard label="Total weighed" value={`${formatNumber(sum(Array.from(totals.values()).map((x) => x.total)), 0)} kg`} tone="gold" hint="All studies, 5-day totals" icon={<Recycle />} />
      </div>
      <Card>
        <CardHeader>
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-slate-400" />
              <Input placeholder="Search studies…" value={t.query} onChange={(e) => t.setQuery(e.target.value)} className="pl-8" aria-label="Search studies" />
            </div>
            <Select value={campus} onChange={(e) => setCampus(e.target.value)} className="w-full sm:w-48" aria-label="Filter by campus">
              <option value="">All campuses</option>
              {campuses.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full sm:w-36" aria-label="Filter by status">
              <option value="">All statuses</option>
              <option>Draft</option>
              <option>Submitted</option>
            </Select>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-full sm:w-40" aria-label="Start date from" title="From" />
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-full sm:w-40" aria-label="Start date to" title="To" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportAll}>
              <FileSpreadsheet /> Export
            </Button>
            {can("create") ? (
              <Button variant="outline" onClick={() => setImporting(true)}>
                <FileUp /> Import Excel
              </Button>
            ) : null}
            {can("create") ? (
              <Link href="/wacs/new" className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand-700 px-4 text-sm font-medium text-white hover:bg-brand-800">
                <Plus className="size-4" /> New study
              </Link>
            ) : null}
          </div>
        </CardHeader>
        {t.filtered.length === 0 ? (
          <EmptyState
            title="No WACS studies"
            description="Create a study to start recording 5-day waste weights, or import a filled standardized form."
            action={
              can("create") ? (
                <Link href="/wacs/new" className="text-sm font-medium text-brand-700 hover:underline">
                  Create the first study
                </Link>
              ) : undefined
            }
          />
        ) : (
          <TableWrap>
            <Table>
              <THead>
                <TR>
                  <SortTH label="Start date" sortKey="date" sort={t.sort} onSort={t.onSort} />
                  <SortTH label="Study" sortKey="title" sort={t.sort} onSort={t.onSort} />
                  <SortTH label="Campus" sortKey="campus" sort={t.sort} onSort={t.onSort} />
                  <TH>Status</TH>
                  <TH className="text-center">Days</TH>
                  <SortTH label="Total (kg)" sortKey="total" sort={t.sort} onSort={t.onSort} className="text-right" />
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <TBody>
                {t.rows.map((s) => {
                  const tt = totals.get(s.id);
                  return (
                    <TR key={s.id}>
                      <TD className="whitespace-nowrap">{formatDate(s.startDate)}</TD>
                      <TD>
                        <Link href={`/wacs/${s.id}`} className="font-medium text-brand-800 hover:underline">
                          {s.title}
                        </Link>{" "}
                        <SampleBadge show={!!s.isSample} />
                        {s.building ? <p className="text-xs text-slate-500">{s.building}</p> : null}
                      </TD>
                      <TD>{s.campus}</TD>
                      <TD>
                        <Badge variant={s.status === "Submitted" ? "success" : "warning"}>{s.status}</Badge>
                      </TD>
                      <TD className="text-center tabular">{tt?.days ?? 0}/5</TD>
                      <TD className="text-right font-medium tabular">{formatNumber(tt?.total ?? 0)}</TD>
                      <TD className="text-right">
                        <div className="flex justify-end gap-1">
                          <Link href={`/wacs/${s.id}`} className="inline-flex size-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100" aria-label={`View ${s.title}`} title="View">
                            <Eye className="size-4" />
                          </Link>
                          {can("edit") ? (
                            <Link href={`/wacs/${s.id}/edit`} className="inline-flex size-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100" aria-label={`Edit ${s.title}`} title="Edit">
                              <Pencil className="size-4" />
                            </Link>
                          ) : null}
                          {can("delete") ? (
                            <Button
                              size="iconSm"
                              variant="ghost"
                              className="hover:text-red-600"
                              aria-label={`Delete ${s.title}`}
                              title="Delete"
                              onClick={async () => {
                                if (await confirm({ title: "Delete WACS study?", description: `"${s.title}" and all its weights will be permanently deleted.`, destructive: true, confirmLabel: "Delete study" })) {
                                  await remove("wacs_studies", s.id, { audit: `Deleted WACS study "${s.title}"` });
                                  toast.success("Study deleted");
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
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3">
          <span className="text-xs text-slate-500">Summary report of the filtered studies</span>
          <ReportActions spec={spec} size="sm" />
        </div>
      </Card>
      {importing ? <ImportDialog onClose={() => setImporting(false)} /> : null}
    </div>
  );
}

function ImportDialog({ onClose }: { onClose: () => void }) {
  const { settings, create, createMany } = useData();
  const { toast } = useFeedback();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [campus, setCampus] = useState("");
  const [startDate, setStartDate] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function run() {
    const e: Record<string, string> = {};
    if (!file) e.file = "Choose the filled standardized workbook (.xlsx).";
    else if (!file.name.toLowerCase().endsWith(".xlsx")) e.file = "Only .xlsx files can be imported.";
    if (!title.trim()) e.title = "Title is required.";
    if (!campus) e.campus = "Campus is required.";
    if (!startDate) e.startDate = "Start date is required.";
    setErrors(e);
    if (Object.keys(e).length || !file) return;
    setBusy(true);
    try {
      const res = parseWacsSheet(await readWorkbook(file));
      const study = await create(
        "wacs_studies",
        { title: title.trim(), campus, building: res.building, startDate, dayDates: ["", "", "", "", ""], conductedBy: "", status: "Draft", submittedAt: "", remarks: `Imported from ${file.name}` } as Omit<WacsStudy, "id" | "createdAt" | "updatedAt">,
        { audit: false },
      );
      const rows = res.entries.filter((x) => x.days.some((d) => d !== null) || x.specify);
      await createMany("wacs_entries", rows.map((x) => ({ ...x, studyId: study.id })), { audit: false });
      toast.success("Workbook imported as a draft", `${rows.length} sub-categories with weights.${res.warnings.length ? " " + res.warnings.join(" ") : ""}`);
      router.push(`/wacs/${study.id}/edit`);
    } catch (err) {
      toast.error("Import failed", err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Import WACS workbook"
      description={`Reads the “WACS” sheet (rows ${WACS_ROWS[0].row}–${WACS_ROWS[WACS_ROWS.length - 1].row}, Day 1–DAY 5) and creates a draft study for review.`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={run} loading={busy}>
            <FileUp /> Import
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Workbook (.xlsx)" htmlFor="imp-file" required error={errors.file} className="sm:col-span-2">
          <input
            ref={fileRef}
            id="imp-file"
            type="file"
            accept=".xlsx"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block w-full rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-brand-700 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white"
          />
        </Field>
        <Field label="Study title" htmlFor="imp-title" required error={errors.title} className="sm:col-span-2">
          <Input id="imp-title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Campus" htmlFor="imp-campus" required error={errors.campus}>
          <Select id="imp-campus" value={campus} onChange={(e) => setCampus(e.target.value)}>
            <option value="">Choose…</option>
            {settings.campuses.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <Field label="Start date (Day 1)" htmlFor="imp-start" required error={errors.startDate}>
          <Input id="imp-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  );
}

function AnalyticsTab() {
  const { data } = useData();
  const [campus, setCampus] = useState("");
  const [includeDrafts, setIncludeDrafts] = useState(false);
  const studies = data.wacs_studies
    .filter((s) => (includeDrafts || s.status === "Submitted") && (!campus || s.campus === campus))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const perStudy = studies.map((s) => ({ s, ...studyTotals(s.id, data.wacs_entries) }));
  const catTotals = WACS_CATEGORIES.map((c) => ({ ...c, total: sum(perStudy.map((p) => p.cats.find((x) => x.code === c.code)?.total ?? 0)) }));
  const grand = sum(catTotals.map((c) => c.total));
  const itemTotals = WACS_ROWS.filter((r) => r.kind === "item")
    .map((r) => ({
      r,
      total: sum(studies.map((s) => sum((data.wacs_entries.find((e) => e.studyId === s.id && e.itemCode === r.code)?.days ?? []).map((d) => d ?? 0)))),
    }))
    .filter((x) => x.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);
  const campuses = Array.from(new Set(data.wacs_studies.map((s) => s.campus)));
  const anySample = studies.some((s) => s.isSample);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Select value={campus} onChange={(e) => setCampus(e.target.value)} className="w-56" aria-label="Campus">
          <option value="">All campuses</option>
          {campuses.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={includeDrafts} onChange={(e) => setIncludeDrafts(e.target.checked)} className="size-4 accent-brand-700" /> Include drafts
        </label>
        <span className="text-sm text-slate-500">
          {studies.length} stud{studies.length === 1 ? "y" : "ies"} · {formatNumber(grand)} kg
        </span>
        {anySample ? <SampleBadge /> : null}
      </div>
      {studies.length === 0 ? (
        <Card>
          <EmptyState title="No studies to analyze" description="Submit a WACS study (or include drafts) to see waste composition analytics." />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 xl:grid-cols-3">
            <ChartCard title="Waste category distribution" description="All selected studies combined" table={{ columns: ["Category", "kg", "Share"], rows: catTotals.map((c) => [c.label, c.total, formatPercent(grand ? c.total / grand : null)]) }}>
              <DonutChart items={catTotals.map((c) => ({ name: c.label, value: c.total, color: c.color }))} centerLabel="kg total" centerValue={formatNumber(grand, 0)} size={150} valueFormat={(v) => `${formatNumber(v, 1)} kg`} />
            </ChartCard>
            <ChartCard className="xl:col-span-2" title="Waste quantities per study" description="5-day totals by waste category (kg)" table={{ columns: ["Study", ...WACS_CATEGORIES.map((c) => c.label), "Total"], rows: perStudy.map((p) => [p.s.title, ...p.cats.map((c) => c.total), p.total]) }}>
              <ColumnChart
                categories={perStudy.map((p) => `${formatDate(p.s.startDate).replace(/, \d{4}$/, "")} ${p.s.campus.split(" ")[0]}`)}
                series={WACS_CATEGORIES.map((c) => ({ name: c.label, color: c.color, values: perStudy.map((p) => p.cats.find((x) => x.code === c.code)?.total ?? 0) }))}
                unit="kg"
                ariaLabel="Waste quantity per study by category"
              />
            </ChartCard>
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <ChartCard title="Top 10 sub-categories" description="Combined 5-day weights" table={{ columns: ["Sub-category", "kg"], rows: itemTotals.map((x) => [x.r.label, x.total]) }}>
              <BarList items={itemTotals.map((x) => ({ label: x.r.label, value: x.total, color: WACS_CATEGORIES.find((c) => c.code === x.r.category)?.color, hint: formatPercent(grand ? x.total / grand : null) }))} unit="kg" />
            </ChartCard>
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Comparative summary</CardTitle>
                  <CardDescription>Share of each waste category per study</CardDescription>
                </div>
              </CardHeader>
              <TableWrap>
                <Table className="text-xs">
                  <THead>
                    <TR>
                      <TH>Study</TH>
                      {WACS_CATEGORIES.map((c) => (
                        <TH key={c.code} className="text-right" title={c.label}>
                          {c.label.split(" ")[0].slice(0, 10)}
                          {c.code === "RPR" ? " (pot.)" : c.code === "RFD" ? " (disp.)" : ""}
                        </TH>
                      ))}
                      <TH className="text-right">kg</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {perStudy.map((p) => (
                      <TR key={p.s.id}>
                        <TD>
                          <Link href={`/wacs/${p.s.id}`} className="text-brand-800 hover:underline">
                            {p.s.title}
                          </Link>
                        </TD>
                        {p.cats.map((c) => (
                          <TD key={c.code} className="text-right tabular">
                            {formatPercent(c.share)}
                          </TD>
                        ))}
                        <TD className="text-right font-medium tabular">{formatNumber(p.total)}</TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </TableWrap>
            </Card>
          </div>
        </>
      )}
      <MonthlyCard />
    </div>
  );
}

function MonthlyCard() {
  const { data } = useData();
  const years = Array.from(new Set(data.waste_generation_logs.map((l) => l.year))).sort((a, b) => b - a);
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-medium text-ink">Monthly waste classification log</p>
          <p className="text-sm text-slate-500">
            {data.waste_generation_logs.length} entries across {years.length} year(s). Building × classification × month, as in the “WASTE CLASSIFICATION” sheet.
          </p>
        </div>
        <Link href="/wacs/monthly" className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand-700 px-4 text-sm font-medium text-white hover:bg-brand-800">
          <CalendarDays className="size-4" /> Open monthly log
        </Link>
      </CardContent>
    </Card>
  );
}
