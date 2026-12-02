import { buildPdf } from "./pdf";
import { INSTITUTION_LINES, type ReportSpec } from "./report-spec";
import { buildXlsx, type XSheet, type XValue } from "./xlsx";

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function openBlob(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const w = window.open(url, "_blank", "noopener");
  if (!w) {
    // Pop-up blocked: fall back to download.
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener";
    a.click();
  }
  setTimeout(() => URL.revokeObjectURL(url), 120_000);
}

export function stamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

export async function downloadReportPdf(spec: ReportSpec) {
  const bytes = await buildPdf(spec);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  downloadBlob(new Blob([copy.buffer], { type: "application/pdf" }), `${spec.fileBase}-${stamp()}.pdf`);
}

/** Generic report → one worksheet with institutional header, sections and tables. */
export function reportToSheet(spec: ReportSpec): XSheet {
  const rows: XValue[][] = [];
  const merges: string[] = [];
  let maxCols = 2;
  for (const s of spec.sections) if (s.kind === "table") maxCols = Math.max(maxCols, s.columns.length);
  const lastCol = String.fromCharCode(64 + Math.min(maxCols, 26));
  const push = (r: XValue[], merge = false) => {
    rows.push(r);
    if (merge && maxCols > 1) merges.push(`A${rows.length}:${lastCol}${rows.length}`);
  };
  push([{ v: INSTITUTION_LINES.republic, s: "note" }], true);
  push([{ v: INSTITUTION_LINES.name, s: "bold" }], true);
  push([{ v: spec.office ?? "", s: "default" }], true);
  push([{ v: spec.title, s: "title" }], true);
  if (spec.subtitle) push([spec.subtitle], true);
  if (spec.period) push([`Reporting period: ${spec.period}`], true);
  push([{ v: `Generated: ${spec.generatedAt}${spec.generatedBy ? ` by ${spec.generatedBy}` : ""}`, s: "note" }], true);
  if (spec.notice) push([{ v: spec.notice, s: "bold" }], true);
  push([]);
  for (const s of spec.sections) {
    if (s.heading) push([{ v: s.heading, s: "bold" }], true);
    if (s.kind === "text") push([s.text], true);
    if (s.kind === "kv") for (const [k, v] of s.pairs) push([{ v: k, s: "boldCell" }, { v, s: "cell" }]);
    if (s.kind === "stats") for (const it of s.items) push([{ v: it.label, s: "boldCell" }, { v: it.value, s: "cell" }]);
    if (s.kind === "table") {
      push(s.columns.map((c) => ({ v: c.label, s: "header" as const })));
      s.rows.forEach((r, i) => {
        const st = s.rowStyles?.[i] ?? "normal";
        push(
          r.map((v) => {
            const isNum = typeof v === "number";
            if (st === "total") return { v, s: isNum ? ("grandNum" as const) : ("grandLabel" as const) };
            if (st === "subtotal" || st === "group" || st === "bold") return { v, s: isNum ? ("subtotalNum" as const) : ("subtotalLabel" as const) };
            return { v, s: isNum ? ("num" as const) : ("cell" as const) };
          }),
        );
      });
      if (!s.rows.length) push([{ v: s.emptyText ?? "No records for the selected filters.", s: "note" }]);
    }
    push([]);
  }
  for (const sig of spec.signatories ?? []) {
    if (!sig.name && !sig.title) continue;
    push([{ v: `${sig.label}:`, s: "note" }]);
    push([{ v: sig.name, s: "bold" }]);
    push([sig.title]);
    push([]);
  }
  const widths: number[] = Array.from({ length: maxCols }, (_, i) => (i === 0 ? 34 : 18));
  for (const s of spec.sections) {
    if (s.kind !== "table") continue;
    const total = s.columns.reduce((a, c) => a + (c.width ?? 1), 0);
    s.columns.forEach((c, i) => {
      widths[i] = Math.max(widths[i], Math.min(60, Math.round(((c.width ?? 1) / total) * 140)));
    });
  }
  return { name: spec.title.slice(0, 31), rows, merges, colWidths: widths };
}

export async function downloadReportXlsx(spec: ReportSpec, extraSheets: XSheet[] = []) {
  const blob = await buildXlsx([reportToSheet(spec), ...extraSheets]);
  downloadBlob(blob, `${spec.fileBase}-${stamp()}.xlsx`);
}
