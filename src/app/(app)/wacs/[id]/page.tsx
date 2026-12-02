"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, FileSpreadsheet, Pencil, Trash2, Undo2 } from "lucide-react";
import { BarList, ChartCard, DonutChart } from "@/components/charts/charts";
import { PageHeader } from "@/components/layout/page-header";
import { LinkedDocuments } from "@/components/shared/documents";
import { ReportActions } from "@/components/shared/report-view";
import { Badge, SampleBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useFeedback } from "@/components/ui/feedback";
import { EmptyState } from "@/components/ui/misc";
import { computeWacs, wacsCategoryTotals, wacsDaysRecorded } from "@/lib/analytics";
import { useAuth } from "@/lib/auth/auth-provider";
import { useData } from "@/lib/data/data-provider";
import { downloadBlob } from "@/lib/export/download";
import { exportWacsStudy } from "@/lib/export/wacs-xlsx";
import { WACS_CATEGORIES, WACS_DAYS } from "@/lib/reference/wacs-form";
import { wacsStudyReport } from "@/lib/reports";
import type { WacsStudy } from "@/lib/types";
import { cn, formatDate, formatDateTime, formatNumber, formatPercent } from "@/lib/utils";

export default function WacsStudyPage() {
  const { id } = useParams<{ id: string }>();
  const { data } = useData();
  const study = data.wacs_studies.find((s) => s.id === id);
  if (!study)
    return (
      <EmptyState
        title="WACS study not found"
        action={
          <Link href="/wacs" className="text-sm font-medium text-brand-700 hover:underline">
            Back to WACS
          </Link>
        }
      />
    );
  return <StudyView study={study} />;
}

function StudyView({ study }: { study: WacsStudy }) {
  const { data, settings, remove, update, log } = useData();
  const { can, user } = useAuth();
  const { toast, confirm } = useFeedback();
  const router = useRouter();
  const [exporting, setExporting] = useState(false);
  const entries = data.wacs_entries.filter((e) => e.studyId === study.id);
  const computed = computeWacs(entries);
  const cats = wacsCategoryTotals(computed);
  const grand = computed.find((c) => c.row.kind === "grandTotal")?.total ?? 0;
  const top = computed
    .filter((c) => c.row.kind === "item" && c.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 8);
  const spec = wacsStudyReport(study, data, settings, user?.fullName);

  return (
    <div>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {study.title} <SampleBadge show={!!study.isSample} />
          </span>
        }
        description={`${study.campus}${study.building ? ` · ${study.building}` : ""} · starting ${formatDate(study.startDate)}`}
        breadcrumbs={[{ label: "WACS Management", href: "/wacs" }, { label: study.title }]}
        actions={
          <>
            <Link href="/wacs" className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium hover:bg-slate-50">
              <ArrowLeft className="size-4" /> All studies
            </Link>
            <Button
              variant="outline"
              loading={exporting}
              onClick={async () => {
                setExporting(true);
                try {
                  const blob = await exportWacsStudy(study, entries);
                  downloadBlob(blob, `WACS-${study.campus.replace(/\W+/g, "-")}-${study.startDate}.xlsx`);
                  await log("export", "wacs_studies", study.id, `Exported WACS study "${study.title}" to Excel`);
                  toast.success("Excel exported", "Standardized WACS layout with formulas");
                } catch (e) {
                  toast.error("Export failed", e instanceof Error ? e.message : String(e));
                } finally {
                  setExporting(false);
                }
              }}
            >
              <FileSpreadsheet /> Excel (WACS form)
            </Button>
            {can("edit") ? (
              <Link href={`/wacs/${study.id}/edit`} className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand-700 px-4 text-sm font-medium text-white hover:bg-brand-800">
                <Pencil className="size-4" /> Edit
              </Link>
            ) : null}
          </>
        }
      />

      {study.isSample ? (
        <p className="mb-4 rounded-lg border border-fuchsia-200 bg-fuchsia-50 p-3 text-sm text-fuchsia-800">This is a SAMPLE study with fictitious weights, used to demonstrate the digital form. It is not an official WACS finding.</p>
      ) : null}

      <div className="mb-5 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Study details</CardTitle>
            <Badge variant={study.status === "Submitted" ? "success" : "warning"}>{study.status}</Badge>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2 text-sm">
              {[
                ["Campus", study.campus],
                ["Building / location", study.building || "—"],
                ["Days with data", `${wacsDaysRecorded(entries)} of 5`],
                ["Conducted by", study.conductedBy || "—"],
                ["Submitted", study.submittedAt ? formatDateTime(study.submittedAt) : "Not yet"],
                ["Remarks", study.remarks || "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="shrink-0 text-slate-500">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              <ReportActions spec={spec} size="sm" />
              {can("edit") && study.status === "Submitted" ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    if (await confirm({ title: "Return to draft?", description: "The study will be editable as a draft and excluded from 'latest submitted' summaries until submitted again." })) {
                      await update("wacs_studies", study.id, { status: "Draft", submittedAt: "" }, { audit: `Returned WACS study "${study.title}" to draft` });
                      toast.success("Returned to draft");
                    }
                  }}
                >
                  <Undo2 /> Return to draft
                </Button>
              ) : null}
              {can("delete") ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-red-600 hover:bg-red-50"
                  onClick={async () => {
                    if (await confirm({ title: "Delete WACS study?", description: `"${study.title}" and all its weights will be permanently deleted.`, destructive: true, confirmLabel: "Delete study" })) {
                      await remove("wacs_studies", study.id, { audit: `Deleted WACS study "${study.title}"` });
                      toast.success("Study deleted");
                      router.push("/wacs");
                    }
                  }}
                >
                  <Trash2 /> Delete
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>
        <ChartCard title="Composition by waste category" description="Share of the 5-day total" table={{ columns: ["Category", "kg", "Share"], rows: cats.map((c) => [c.label, c.total, formatPercent(c.share)]) }}>
          <DonutChart items={cats.map((c) => ({ name: c.label, value: c.total, color: c.color }))} centerLabel="kg total" centerValue={formatNumber(grand, 1)} size={150} valueFormat={(v) => `${formatNumber(v, 1)} kg`} />
        </ChartCard>
        <ChartCard title="Largest sub-categories" description="Top items by 5-day weight" table={{ columns: ["Sub-category", "kg"], rows: top.map((t) => [t.row.label, t.total]) }}>
          {top.length ? (
            <BarList items={top.map((t) => ({ label: t.row.label, value: t.total, color: WACS_CATEGORIES.find((c) => c.code === t.row.category)?.color, hint: formatPercent(t.share) }))} unit="kg" />
          ) : (
            <p className="py-6 text-center text-sm text-slate-500">No weights recorded.</p>
          )}
        </ChartCard>
      </div>

      <Card className="mb-5">
        <CardHeader>
          <CardTitle>WACS form — weight (kg)</CardTitle>
          <span className="text-xs text-slate-500">Totals, sub-totals and % are computed</span>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-sm">
            <thead className="bg-brand-700 text-xs uppercase tracking-wide text-white">
              <tr>
                <th className="px-3 py-2 text-left">Waste Category</th>
                <th className="px-3 py-2 text-left">Sub-Category</th>
                {WACS_DAYS.map((d, i) => (
                  <th key={d} className="px-2 py-2 text-right">
                    {d}
                    {study.dayDates[i] ? <span className="block font-normal normal-case text-brand-100">{formatDate(study.dayDates[i])}</span> : null}
                  </th>
                ))}
                <th className="px-3 py-2 text-right">Total</th>
                <th className="px-3 py-2 text-right">%</th>
              </tr>
            </thead>
            <tbody>
              {WACS_CATEGORIES.map((cat) => {
                const rows = computed.filter((c) => c.row.category === cat.code);
                return rows.map((c, i) => (
                  <tr
                    key={c.row.code}
                    className={cn(
                      "border-t border-slate-100",
                      c.row.kind === "group" && "bg-brand-50/70",
                      c.row.kind === "groupTotal" && "bg-slate-50 font-medium",
                      c.row.kind === "subtotal" && "bg-gold-50 font-semibold",
                    )}
                  >
                    {i === 0 ? (
                      <td rowSpan={rows.length} className="border-r border-slate-200 bg-white px-3 py-2 align-top text-xs font-semibold text-ink">
                        <span className="mr-1.5 inline-block size-2.5 rounded-sm align-middle" style={{ background: cat.color }} aria-hidden />
                        {cat.label}
                      </td>
                    ) : null}
                    <td className={cn("px-3 py-1.5", c.row.group && c.row.kind !== "group" && "pl-6", c.row.kind === "group" && "text-xs font-semibold text-brand-900")}>
                      {c.row.label}
                      {c.row.specify && c.specify ? <span className="text-slate-500">: {c.specify}</span> : null}
                    </td>
                    {c.row.kind === "group" ? (
                      <td colSpan={7} />
                    ) : (
                      <>
                        {c.days.map((d, k) => (
                          <td key={k} className="px-2 py-1.5 text-right tabular">
                            {d === null ? <span className="text-slate-300">—</span> : formatNumber(d)}
                          </td>
                        ))}
                        <td className="px-3 py-1.5 text-right font-medium tabular">{formatNumber(c.total)}</td>
                        <td className="px-3 py-1.5 text-right text-slate-500 tabular">{c.share === null ? "—" : formatPercent(c.share)}</td>
                      </>
                    )}
                  </tr>
                ));
              })}
              {computed
                .filter((c) => c.row.kind === "grandTotal")
                .map((c) => (
                  <tr key="grand" className="border-t-2 border-gold-400 bg-gold-100 font-bold">
                    <td className="px-3 py-2" colSpan={2}>
                      TOTAL
                    </td>
                    {c.days.map((d, k) => (
                      <td key={k} className="px-2 py-2 text-right tabular">
                        {d === null ? "—" : formatNumber(d)}
                      </td>
                    ))}
                    <td className="px-3 py-2 text-right tabular">{formatNumber(c.total)}</td>
                    <td className="px-3 py-2 text-right tabular">{grand > 0 ? "100%" : "—"}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardContent>
          <LinkedDocuments linkedType="wacs_study" linkedId={study.id} defaultCategory="WACS / Waste Profiling Data" campus={study.campus} title="Field sheets, photos and supporting files" />
        </CardContent>
      </Card>
    </div>
  );
}
