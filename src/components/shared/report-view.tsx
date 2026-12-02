"use client";

import { useState } from "react";
import { FileDown, FileSpreadsheet, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFeedback } from "@/components/ui/feedback";
import { useAuth } from "@/lib/auth/auth-provider";
import { useData } from "@/lib/data/data-provider";
import { downloadReportPdf, downloadReportXlsx } from "@/lib/export/download";
import { INSTITUTION_LINES, type ReportSpec } from "@/lib/export/report-spec";
import type { XSheet } from "@/lib/export/xlsx";
import { cn, formatNumber } from "@/lib/utils";

/** Print only the report: clone the visible report into a top-level print root. */
export function printReport() {
  const areas = Array.from(document.querySelectorAll<HTMLElement>(".print-area"));
  const source = areas[areas.length - 1];
  if (!source) {
    window.print();
    return;
  }
  document.getElementById("print-root")?.remove();
  const root = document.createElement("div");
  root.id = "print-root";
  root.appendChild(source.cloneNode(true));
  document.body.appendChild(root);
  document.body.classList.add("printing-report");
  const done = () => {
    document.body.classList.remove("printing-report");
    root.remove();
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  window.print();
}

export function ReportActions({ spec, extraSheets, size = "default" }: { spec: ReportSpec; extraSheets?: () => XSheet[]; size?: "default" | "sm" }) {
  const { toast } = useFeedback();
  const { can } = useAuth();
  const { log } = useData();
  const [busy, setBusy] = useState<"" | "pdf" | "xlsx">("");
  if (!can("report")) return null;
  const run = async (kind: "pdf" | "xlsx") => {
    setBusy(kind);
    try {
      if (kind === "pdf") await downloadReportPdf(spec);
      else await downloadReportXlsx(spec, extraSheets?.() ?? []);
      await log("export", "reports", "", `Exported "${spec.title}" as ${kind.toUpperCase()}`);
      toast.success(kind === "pdf" ? "PDF generated" : "Excel file generated", spec.title);
    } catch (e) {
      toast.error("Export failed", e instanceof Error ? e.message : String(e));
    } finally {
      setBusy("");
    }
  };
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" size={size} onClick={printReport}>
        <Printer /> Print
      </Button>
      <Button variant="outline" size={size} onClick={() => run("pdf")} loading={busy === "pdf"}>
        <FileDown /> PDF
      </Button>
      <Button variant="outline" size={size} onClick={() => run("xlsx")} loading={busy === "xlsx"}>
        <FileSpreadsheet /> Excel
      </Button>
    </div>
  );
}

/** Institutional printable rendering of a ReportSpec. */
export function ReportDocument({ spec, className }: { spec: ReportSpec; className?: string }) {
  return (
    <article className={cn("print-area rounded-xl border border-slate-200 bg-white p-6 text-ink shadow-card sm:p-8", className)}>
      <header className="flex items-center gap-4 border-b-[3px] border-brand-700 pb-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/psu-logo.jpg" alt="Pangasinan State University seal" className="size-16 shrink-0 object-contain" />
        <div className="leading-tight">
          <p className="text-[11px] text-slate-500">{INSTITUTION_LINES.republic}</p>
          <p className="text-lg font-bold tracking-wide text-brand-900">{INSTITUTION_LINES.name}</p>
          <p className="text-sm">{spec.office}</p>
          <p className="text-[11px] text-slate-500">{INSTITUTION_LINES.location}</p>
        </div>
      </header>
      <div className="h-0.5 bg-gold-400" aria-hidden />
      <div className="mt-5">
        <h2 className="text-lg font-bold uppercase tracking-wide">{spec.title}</h2>
        {spec.subtitle ? <p className="text-sm text-slate-700">{spec.subtitle}</p> : null}
        <p className="mt-1 text-xs text-slate-500">
          {spec.period ? <>Reporting period: {spec.period} · </> : null}Generated: {spec.generatedAt}
          {spec.generatedBy ? ` by ${spec.generatedBy}` : ""}
        </p>
        {spec.notice ? <p className="mt-3 rounded-md border border-gold-300 bg-gold-50 px-3 py-2 text-xs font-semibold text-gold-700">{spec.notice}</p> : null}
      </div>
      {spec.sections.map((s, si) => (
        <section key={si} className="mt-6">
          {s.heading ? (
            <h3 className="mb-2 border-b border-slate-200 pb-1 text-sm font-semibold text-brand-900">{s.heading}</h3>
          ) : null}
          {s.kind === "text" ? <p className="whitespace-pre-line text-sm">{s.text}</p> : null}
          {s.kind === "kv" ? (
            <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[minmax(140px,220px)_1fr]">
              {s.pairs.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="font-medium text-slate-500">{k}</dt>
                  <dd className="whitespace-pre-line">{v || "—"}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {s.kind === "stats" ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {s.items.map((it) => (
                <div key={it.label} className="rounded-lg border border-slate-200 bg-brand-50/60 p-3">
                  <p className="text-lg font-semibold text-brand-800 tabular">{it.value}</p>
                  <p className="text-xs text-slate-600">{it.label}</p>
                </div>
              ))}
            </div>
          ) : null}
          {s.kind === "table" ? (
            <div className="overflow-x-auto">
              <table className={cn("w-full border-collapse text-xs", s.columns.length > 6 && "min-w-[860px]")}>
                <thead>
                  <tr>
                    {s.columns.map((c) => (
                      <th key={c.label} className={cn("border border-brand-800 bg-brand-700 px-2 py-1.5 font-semibold text-white", c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left")}>
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {s.rows.length === 0 ? (
                    <tr>
                      <td colSpan={s.columns.length} className="border border-slate-200 px-2 py-3 text-center italic text-slate-500">
                        {s.emptyText ?? "No records for the selected filters."}
                      </td>
                    </tr>
                  ) : (
                    s.rows.map((r, ri) => {
                      const st = s.rowStyles?.[ri] ?? "normal";
                      return (
                        <tr key={ri} className={cn(st === "total" && "bg-gold-100 font-bold", (st === "subtotal" || st === "group") && "bg-brand-50 font-semibold", st === "bold" && "font-semibold")}>
                          {r.map((v, ci) => (
                            <td
                              key={ci}
                              className={cn(
                                "border border-slate-200 px-2 py-1.5 align-top",
                                s.columns[ci]?.align === "right" && "text-right tabular",
                                s.columns[ci]?.align === "center" && "text-center",
                              )}
                            >
                              {typeof v === "number" ? formatNumber(v) : v}
                            </td>
                          ))}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      ))}
      {(spec.signatories ?? []).some((s) => s.name || s.title) ? (
        <div className="mt-10 grid gap-8 sm:grid-cols-2">
          {spec.signatories!
            .filter((s) => s.name || s.title)
            .map((s) => (
              <div key={s.label} className="text-sm">
                <p className="text-slate-500">{s.label}:</p>
                <div className="mt-8 w-64 border-t border-ink pt-1">
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-xs text-slate-600">{s.title}</p>
                </div>
              </div>
            ))}
        </div>
      ) : null}
    </article>
  );
}
