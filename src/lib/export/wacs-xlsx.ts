/**
 * Excel export/import in the layout of "WACS -standardized form.xlsx".
 *  - Sheet "WACS": rows 2–66 occupy the same cells as the original form.
 *  - Sheet "WASTE CLASSIFICATION": same block layout (building × 5 classes, Jan–Dec).
 */
import { computeWacs, wacsCategoryTotals } from "@/lib/analytics";
import { MONTHS, WACS_CATEGORIES, WACS_ROWS, WC_BUILDINGS, WC_CLASSIFICATIONS, type WacsRow } from "@/lib/reference/wacs-form";
import type { WacsEntry, WacsStudy, WasteGenerationLog } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { buildXlsx, colName, readXlsx, type ReadSheet, type XSheet, type XValue } from "./xlsx";

const DAY_COLS = ["F", "G", "H", "I", "J"];
const ALL_COLS = [...DAY_COLS, "K"];

function childRefs(row: WacsRow): number[] {
  if (row.kind === "groupTotal") return WACS_ROWS.filter((r) => r.kind === "item" && r.group === row.group && r.category === row.category).map((r) => r.row);
  if (row.kind === "subtotal")
    return WACS_ROWS.filter((r) => r.category === row.category && ((r.kind === "item" && !r.group) || r.kind === "groupTotal")).map((r) => r.row);
  if (row.kind === "grandTotal") return WACS_ROWS.filter((r) => r.kind === "subtotal").map((r) => r.row);
  return [];
}

function formulaFor(col: string, rows: number[]): string {
  if (!rows.length) return "0";
  // Collapse consecutive rows into ranges.
  const parts: string[] = [];
  let start = rows[0];
  let prev = rows[0];
  for (const r of [...rows.slice(1), -1]) {
    if (r === prev + 1) {
      prev = r;
      continue;
    }
    parts.push(start === prev ? `${col}${start}` : `SUM(${col}${start}:${col}${prev})`);
    start = r;
    prev = r;
  }
  return parts.join("+");
}

export function wacsStudySheets(study: WacsStudy, entries: WacsEntry[]): XSheet[] {
  const computed = computeWacs(entries);
  const byRow = new Map(computed.map((c) => [c.row.row, c]));
  const rows: XValue[][] = Array.from({ length: 66 }, () => []);
  const set = (a1Row: number, colIdx: number, v: XValue) => {
    rows[a1Row - 1][colIdx] = v;
  };
  set(1, 0, { v: `WASTE ANALYSIS AND CHARACTERIZATION STUDY (WACS) — ${study.title}`, s: "title" });
  set(2, 0, { v: "Building", s: "header" });
  set(2, 1, { v: "Waste Category", s: "header" });
  set(2, 2, { v: "", s: "header" });
  set(2, 3, { v: "Sub-Category", s: "header" });
  set(2, 4, { v: "", s: "header" });
  set(2, 5, { v: "WEIGHT (kg)", s: "header" });
  for (let i = 6; i <= 10; i++) set(2, i, { v: "", s: "header" });
  set(3, 0, { v: "", s: "header" });
  set(3, 1, { v: "", s: "header" });
  set(3, 2, { v: "", s: "header" });
  set(3, 3, { v: "", s: "header" });
  set(3, 4, { v: "", s: "header" });
  ["Day 1", "Day 2", "Day 3", "Day 4", "DAY 5", "Total"].forEach((d, i) => set(3, 5 + i, { v: d, s: "header" }));

  const buildingText = [study.campus, study.building].filter(Boolean).join(" — ") + (study.startDate ? ` ${formatDate(study.startDate)}` : "");
  set(4, 0, { v: buildingText, s: "category" });
  for (let r = 5; r <= 66; r++) set(r, 0, { v: "", s: "category" });
  for (const c of WACS_CATEGORIES) {
    set(c.firstRow, 1, { v: c.label, s: "category" });
    for (let r = c.firstRow; r <= c.lastRow; r++) {
      if (r !== c.firstRow) set(r, 1, { v: "", s: "category" });
      set(r, 2, { v: "", s: "category" });
    }
  }
  set(66, 1, { v: "", s: "grandLabel" });
  set(66, 2, { v: "", s: "grandLabel" });

  for (const wr of WACS_ROWS) {
    const comp = byRow.get(wr.row);
    const label = wr.specify && comp?.specify ? `${wr.label}: ${comp.specify}` : wr.label;
    const labelStyle = wr.kind === "item" ? "cell" : wr.kind === "grandTotal" ? "grandLabel" : "subtotalLabel";
    set(wr.row, 3, { v: label, s: labelStyle });
    set(wr.row, 4, { v: "", s: labelStyle });
    if (wr.kind === "group") {
      ALL_COLS.forEach((_, i) => set(wr.row, 5 + i, { v: "", s: "subtotalLabel" }));
      continue;
    }
    const numStyle = wr.kind === "item" ? "num" : wr.kind === "grandTotal" ? "grandNum" : "subtotalNum";
    DAY_COLS.forEach((col, i) => {
      const val = comp?.days[i] ?? null;
      if (wr.kind === "item") set(wr.row, 5 + i, val === null ? { v: null, s: numStyle } : { v: val, s: numStyle });
      else set(wr.row, 5 + i, { f: formulaFor(col, childRefs(wr)), v: val ?? 0, s: numStyle });
    });
    set(wr.row, 10, { f: `SUM(F${wr.row}:J${wr.row})`, v: comp?.total ?? 0, s: numStyle });
  }

  const merges = ["A2:A3", "B2:C3", "D2:E3", "F2:K2", "A4:A65", "B66:C66"];
  for (const c of WACS_CATEGORIES) merges.push(`B${c.firstRow}:C${c.lastRow}`);
  for (let r = 4; r <= 66; r++) merges.push(`D${r}:E${r}`);

  // Study details below the form (outside the original range).
  const meta: [string, string][] = [
    ["Study title", study.title],
    ["Campus", study.campus],
    ["Building / location", study.building],
    ["Start date", formatDate(study.startDate)],
    ...study.dayDates.map((d, i): [string, string] => [`Day ${i + 1} date`, d ? formatDate(d) : ""]),
    ["Conducted by", study.conductedBy],
    ["Status", study.status],
    ["Remarks", study.remarks],
  ];
  if (study.isSample) meta.push(["NOTE", "SAMPLE record — demonstration data, not an official PSU finding."]);
  rows.push([]);
  rows.push([{ v: "STUDY DETAILS", s: "bold" }]);
  for (const [k, v] of meta) rows.push([{ v: k, s: "boldCell" }, { v, s: "cell" }]);
  rows.push([]);
  rows.push([{ v: "Totals and sub-totals are computed (the original form leaves them blank).", s: "note" }]);

  const wacs: XSheet = {
    name: "WACS",
    rows,
    merges,
    colWidths: [24, 14, 14, 36, 22, 11, 11, 11, 11, 11, 13],
    freezeRows: 3,
  };

  const cat = wacsCategoryTotals(computed);
  const compRows: XValue[][] = [
    [{ v: "WASTE COMPOSITION (computed from the WACS sheet)", s: "title" }],
    [{ v: study.title, s: "note" }],
    [],
    [{ v: "Waste Category", s: "header" }, { v: "Total (kg)", s: "header" }, { v: "Share of total", s: "header" }],
    ...cat.map((c) => [{ v: c.label, s: "cell" as const }, { v: c.total, s: "num" as const }, { v: c.share === null ? "" : `${(c.share * 100).toFixed(1)}%`, s: "cell" as const }]),
    [{ v: "TOTAL", s: "grandLabel" }, { v: computed.find((c) => c.row.kind === "grandTotal")?.total ?? 0, s: "grandNum" }, { v: "100%", s: "grandLabel" }],
    [],
    [{ v: "Sub-Category (item)", s: "header" }, { v: "Waste Category", s: "header" }, { v: "Total (kg)", s: "header" }, { v: "Share of total", s: "header" }],
    ...computed
      .filter((c) => c.row.kind === "item" && c.total > 0)
      .sort((a, b) => b.total - a.total)
      .map((c) => [
        { v: c.row.specify && c.specify ? `${c.row.label}: ${c.specify}` : c.row.label, s: "cell" as const },
        { v: WACS_CATEGORIES.find((k) => k.code === c.row.category)?.label ?? "", s: "cell" as const },
        { v: c.total, s: "num" as const },
        { v: c.share === null ? "" : `${(c.share * 100).toFixed(1)}%`, s: "cell" as const },
      ]),
  ];
  return [wacs, { name: "Composition", rows: compRows, colWidths: [48, 40, 14, 14] }];
}

export async function exportWacsStudy(study: WacsStudy, entries: WacsEntry[]): Promise<Blob> {
  return buildXlsx(wacsStudySheets(study, entries));
}

/* ------------------------- WASTE CLASSIFICATION ------------------------- */

export function wasteClassificationSheet(logs: WasteGenerationLog[], buildings: string[], title: string): XSheet {
  const rows: XValue[][] = [];
  const merges: string[] = [];
  rows.push([{ v: title, s: "title" }]);
  rows.push([null, { v: "Waste Classification", s: "header" }, { v: "", s: "header" }, { v: "", s: "header" }]);
  merges.push("B2:D2");
  rows.push([null, { v: "Month", s: "header" }, { v: "", s: "header" }, ...MONTHS.map((m) => ({ v: m, s: "header" as const })), { v: "Total (computed)", s: "header" }]);
  merges.push("B3:C3");
  rows.push([null, { v: "Office Building", s: "header" }, { v: "Waste Classification", s: "header" }, ...MONTHS.map(() => ({ v: "Amount (kg)", s: "header" as const })), { v: "kg", s: "header" }]);
  const lookup = new Map<string, number | null>();
  for (const l of logs) lookup.set(`${l.building}|${l.classification}|${l.month}`, l.amountKg);
  const extra = Array.from(new Set(logs.map((l) => l.building))).filter((b) => !buildings.includes(b));
  for (const b of [...buildings, ...extra]) {
    const first = rows.length + 1;
    WC_CLASSIFICATIONS.forEach((c, ci) => {
      const r = rows.length + 1;
      const vals = MONTHS.map((_, mi) => {
        const v = lookup.get(`${b}|${c.name}|${mi + 1}`);
        return v === undefined || v === null ? { v: null, s: "num" as const } : { v, s: "num" as const };
      });
      const total = vals.reduce((a, x) => a + (typeof x.v === "number" ? x.v : 0), 0);
      rows.push([null, { v: ci === 0 ? b : "", s: "category" }, { v: c.name, s: "cell" }, ...vals, { f: `SUM(D${r}:O${r})`, v: total, s: "subtotalNum" }]);
    });
    merges.push(`B${first}:B${first + 4}`);
  }
  rows.push([]);
  rows.push([null, { v: "Amounts are in kilograms. Blank = not recorded; 0 = none.", s: "note" }]);
  return { name: "WASTE CLASSIFICATION", rows, merges, colWidths: [3, 22, 20, ...MONTHS.map(() => 11), 14], freezeRows: 4 };
}

/* ------------------------------- Import ------------------------------- */

const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9&]+/g, " ").trim();

/** Parse amounts like 29, "29 kilos", "8.4 kg", "None". */
export function parseAmount(v: unknown): number | null {
  if (typeof v === "number") return isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (!t) return null;
  if (/^(none|n\/a|-|—)$/i.test(t)) return 0;
  const m = /-?\d+(?:[.,]\d+)?/.exec(t.replace(/,(?=\d{3}\b)/g, ""));
  return m ? Number(m[0].replace(",", ".")) : null;
}

export interface WacsImportResult {
  building: string;
  entries: { itemCode: string; days: (number | null)[]; specify: string }[];
  matchedItems: number;
  warnings: string[];
}

function findSheet(sheets: ReadSheet[], test: (name: string) => boolean): ReadSheet | undefined {
  return sheets.find((s) => test(s.name.trim().toUpperCase()));
}

export function parseWacsSheet(sheets: ReadSheet[]): WacsImportResult {
  const sheet = findSheet(sheets, (n) => n === "WACS") ?? findSheet(sheets, (n) => n.includes("WACS"));
  if (!sheet) throw new Error('No sheet named "WACS" was found in the workbook.');
  const warnings: string[] = [];
  const labelCol = 3; // D
  let pointer = 0;
  const items = new Map<string, { itemCode: string; days: (number | null)[]; specify: string }>();
  for (let r = 1; r <= sheet.maxRow; r++) {
    const raw = sheet.get(r - 1, labelCol);
    if (raw === undefined) continue;
    const text = String(raw);
    const [labelPart, ...rest] = text.split(":");
    const n = norm(labelPart);
    let idx = -1;
    for (let k = pointer; k < WACS_ROWS.length; k++) {
      if (norm(WACS_ROWS[k].label) === n) {
        idx = k;
        break;
      }
    }
    if (idx < 0) continue;
    pointer = idx + 1;
    const wr = WACS_ROWS[idx];
    if (wr.kind !== "item") continue;
    const days = DAY_COLS.map((_, i) => parseAmount(sheet.get(r - 1, 5 + i)));
    items.set(wr.code, { itemCode: wr.code, days, specify: wr.specify ? rest.join(":").trim() : "" });
  }
  const totalItems = WACS_ROWS.filter((r) => r.kind === "item").length;
  if (items.size < totalItems) warnings.push(`${totalItems - items.size} sub-category row(s) were not found and were left blank.`);
  const negatives = Array.from(items.values()).filter((e) => e.days.some((d) => d !== null && d < 0));
  if (negatives.length) warnings.push("Negative weights were found and set to blank.");
  for (const e of items.values()) e.days = e.days.map((d) => (d !== null && d < 0 ? null : d));
  return { building: sheet.text("A4"), entries: Array.from(items.values()), matchedItems: items.size, warnings };
}

export interface ClassificationImportRow {
  building: string;
  classification: string;
  month: number;
  amountKg: number | null;
}

export function parseClassificationSheet(sheets: ReadSheet[]): { rows: ClassificationImportRow[]; warnings: string[] } {
  const sheet = findSheet(sheets, (n) => n.includes("CLASSIFICATION"));
  if (!sheet) throw new Error('No sheet named "WASTE CLASSIFICATION" was found in the workbook.');
  const warnings: string[] = [];
  // Locate the header row containing month names.
  let headerRow = -1;
  const monthCols = new Map<number, number>();
  for (let r = 0; r < Math.min(sheet.maxRow, 15) && headerRow < 0; r++) {
    for (let c = 0; c < 30; c++) {
      const v = sheet.get(r, c);
      if (typeof v !== "string") continue;
      const mi = MONTHS.findIndex((m) => m.toLowerCase() === v.trim().toLowerCase());
      if (mi >= 0) {
        headerRow = r;
        monthCols.set(c, mi + 1);
      }
    }
  }
  if (headerRow < 0) throw new Error("Could not find the month header row (January … December).");
  // Building column = column just left of the classification column.
  let classCol = -1;
  for (let c = 0; c < 10 && classCol < 0; c++) {
    for (let r = headerRow + 1; r < Math.min(sheet.maxRow, headerRow + 12); r++) {
      const v = sheet.get(r, c);
      if (typeof v === "string" && WC_CLASSIFICATIONS.some((k) => norm(k.source) === norm(v) || norm(k.name) === norm(v))) {
        classCol = c;
        break;
      }
    }
  }
  if (classCol < 1) throw new Error("Could not find the Waste Classification column.");
  const buildingCol = classCol - 1;
  const rows: ClassificationImportRow[] = [];
  let currentBuilding = "";
  for (let r = headerRow + 1; r < sheet.maxRow; r++) {
    const b = sheet.get(r, buildingCol);
    if (typeof b === "string" && b.trim() && norm(b) !== "OFFICE BUILDING") {
      const t = b.trim();
      currentBuilding = WC_BUILDINGS.find((x) => norm(x.source) === norm(t))?.name ?? t;
    }
    const cl = sheet.get(r, classCol);
    if (typeof cl !== "string" || !currentBuilding) continue;
    const cls = WC_CLASSIFICATIONS.find((k) => norm(k.source) === norm(cl) || norm(k.name) === norm(cl));
    if (!cls) continue;
    for (const [c, month] of monthCols) {
      const raw = sheet.get(r, c);
      if (raw === undefined) continue;
      const amt = parseAmount(raw);
      if (amt === null) {
        warnings.push(`Unreadable amount "${String(raw)}" at ${colName(c)}${r + 1}; skipped.`);
        continue;
      }
      rows.push({ building: currentBuilding, classification: cls.name, month, amountKg: amt < 0 ? null : amt });
    }
  }
  return { rows, warnings };
}

export async function readWorkbook(file: Blob): Promise<ReadSheet[]> {
  return readXlsx(await file.arrayBuffer());
}
