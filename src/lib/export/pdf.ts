import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import { INSTITUTION_LINES, type ReportSection, type ReportSpec } from "./report-spec";

const BRAND = rgb(0.027, 0.231, 0.471); // #073B78 PSU blue
const NAVY = rgb(0.02, 0.173, 0.353); // #052C5A
const GOLD = rgb(0.98, 0.8, 0.082); // #FACC15 PSU yellow
const TEXT = rgb(0.09, 0.145, 0.329); // #172554
const MUTED = rgb(0.392, 0.455, 0.545); // #64748B
const LINE = rgb(0.804, 0.839, 0.89); // #CDD6E3
const SUBTLE_FILL = rgb(0.91, 0.937, 0.973); // #E8EFF8
const TOTAL_FILL = rgb(0.996, 0.965, 0.839); // #FEF6D6
const WHITE = rgb(1, 1, 1);

const WIN_ANSI_EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";

/** Standard PDF fonts use WinAnsi; replace anything that cannot be encoded. */
export function pdfSafe(text: string): string {
  let out = "";
  for (const ch of text.replace(/\r/g, "")) {
    const code = ch.codePointAt(0) ?? 63;
    if (ch === "\n" || ch === "\t") out += ch === "\t" ? " " : ch;
    else if ((code >= 32 && code <= 126) || (code >= 160 && code <= 255) || WIN_ANSI_EXTRA.includes(ch)) out += ch;
    else if (ch === "≥") out += ">=";
    else if (ch === "≤") out += "<=";
    else if (ch === "✓" || ch === "✔") out += "Yes";
    else if (ch === "✗" || ch === "✘") out += "No";
    else if (ch === "→") out += "->";
    else out += "?";
  }
  return out;
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const para of pdfSafe(text).split("\n")) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) {
      lines.push("");
      continue;
    }
    let line = "";
    for (const w0 of words) {
      let w = w0;
      // Break very long words.
      while (font.widthOfTextAtSize(w, size) > maxWidth) {
        let cut = w.length - 1;
        while (cut > 1 && font.widthOfTextAtSize(w.slice(0, cut), size) > maxWidth) cut--;
        if (line) {
          lines.push(line);
          line = "";
        }
        lines.push(w.slice(0, cut));
        w = w.slice(cut);
      }
      const candidate = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) line = candidate;
      else {
        if (line) lines.push(line);
        line = w;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

interface Ctx {
  doc: PDFDocument;
  page: PDFPage;
  y: number;
  width: number;
  height: number;
  margin: number;
  font: PDFFont;
  bold: PDFFont;
  italic: PDFFont;
  logo: PDFImage | null;
  spec: ReportSpec;
}

const FOOTER_SPACE = 34;

function newPage(ctx: Ctx, withHeader = false) {
  ctx.page = ctx.doc.addPage([ctx.width, ctx.height]);
  ctx.y = ctx.height - ctx.margin;
  if (withHeader) drawHeader(ctx);
  else drawRunningHeader(ctx);
}

function ensure(ctx: Ctx, needed: number) {
  if (ctx.y - needed < ctx.margin + FOOTER_SPACE) newPage(ctx);
}

function drawRunningHeader(ctx: Ctx) {
  const { page, margin, width } = ctx;
  const top = ctx.height - margin;
  if (ctx.logo) {
    const h = 20;
    const w = (ctx.logo.width / ctx.logo.height) * h;
    page.drawImage(ctx.logo, { x: margin, y: top - h, width: w, height: h });
  }
  page.drawText(pdfSafe(`${INSTITUTION_LINES.name} — ${ctx.spec.title}`), { x: margin + 26, y: top - 13, size: 8, font: ctx.bold, color: NAVY });
  page.drawLine({ start: { x: margin, y: top - 26 }, end: { x: width - margin, y: top - 26 }, thickness: 0.5, color: LINE });
  ctx.y = top - 36;
}

function drawHeader(ctx: Ctx) {
  const { page, margin, width, spec } = ctx;
  let top = ctx.height - margin;
  const logoH = 58;
  if (ctx.logo) {
    const w = (ctx.logo.width / ctx.logo.height) * logoH; // preserve aspect ratio
    page.drawImage(ctx.logo, { x: margin, y: top - logoH, width: w, height: logoH });
  }
  const tx = margin + logoH + 12;
  page.drawText(INSTITUTION_LINES.republic, { x: tx, y: top - 12, size: 8.5, font: ctx.font, color: MUTED });
  page.drawText(INSTITUTION_LINES.name, { x: tx, y: top - 27, size: 14, font: ctx.bold, color: NAVY });
  page.drawText(pdfSafe(spec.office ?? "Waste Management and Pollution Control Office"), { x: tx, y: top - 41, size: 9.5, font: ctx.font, color: TEXT });
  page.drawText(INSTITUTION_LINES.location, { x: tx, y: top - 53, size: 8.5, font: ctx.font, color: MUTED });
  top -= logoH + 10;
  page.drawRectangle({ x: margin, y: top - 3, width: width - margin * 2, height: 3, color: BRAND });
  page.drawRectangle({ x: margin, y: top - 5, width: width - margin * 2, height: 1.2, color: GOLD });
  ctx.y = top - 26;

  for (const line of wrap(spec.title.toUpperCase(), ctx.bold, 14, width - margin * 2)) {
    page.drawText(line, { x: margin, y: ctx.y, size: 14, font: ctx.bold, color: TEXT });
    ctx.y -= 18;
  }
  if (spec.subtitle) {
    for (const line of wrap(spec.subtitle, ctx.font, 10, width - margin * 2)) {
      page.drawText(line, { x: margin, y: ctx.y, size: 10, font: ctx.font, color: TEXT });
      ctx.y -= 13;
    }
  }
  const meta = [spec.period ? `Reporting period: ${spec.period}` : "", `Generated: ${spec.generatedAt}${spec.generatedBy ? ` by ${spec.generatedBy}` : ""}`]
    .filter(Boolean)
    .join("     ");
  page.drawText(pdfSafe(meta), { x: margin, y: ctx.y, size: 8.5, font: ctx.font, color: MUTED });
  ctx.y -= 16;
  if (spec.notice) {
    const lines = wrap(spec.notice, ctx.bold, 8.5, width - margin * 2 - 16);
    const h = lines.length * 11 + 10;
    page.drawRectangle({ x: margin, y: ctx.y - h + 8, width: width - margin * 2, height: h, color: rgb(0.996, 0.976, 0.882), borderColor: GOLD, borderWidth: 0.8 });
    let yy = ctx.y - 3;
    for (const l of lines) {
      page.drawText(l, { x: margin + 8, y: yy, size: 8.5, font: ctx.bold, color: rgb(0.541, 0.38, 0) });
      yy -= 11;
    }
    ctx.y -= h + 8;
  }
}

function heading(ctx: Ctx, text: string) {
  ensure(ctx, 40);
  ctx.y -= 6;
  ctx.page.drawText(pdfSafe(text), { x: ctx.margin, y: ctx.y, size: 11, font: ctx.bold, color: NAVY });
  ctx.y -= 5;
  ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + 40, y: ctx.y }, thickness: 1.5, color: GOLD });
  ctx.y -= 12;
}

function drawSection(ctx: Ctx, s: ReportSection) {
  const contentW = ctx.width - ctx.margin * 2;
  if (s.heading) heading(ctx, s.heading);
  if (s.kind === "text") {
    for (const line of wrap(s.text, ctx.font, 9.5, contentW)) {
      ensure(ctx, 13);
      ctx.page.drawText(line, { x: ctx.margin, y: ctx.y, size: 9.5, font: ctx.font, color: TEXT });
      ctx.y -= 13;
    }
    ctx.y -= 6;
    return;
  }
  if (s.kind === "kv") {
    const labelW = Math.min(170, contentW * 0.32);
    for (const [k, v] of s.pairs) {
      const lines = wrap(v || "—", ctx.font, 9.5, contentW - labelW - 8);
      ensure(ctx, lines.length * 12 + 4);
      ctx.page.drawText(pdfSafe(k), { x: ctx.margin, y: ctx.y, size: 9, font: ctx.bold, color: MUTED });
      for (const l of lines) {
        ctx.page.drawText(l, { x: ctx.margin + labelW, y: ctx.y, size: 9.5, font: ctx.font, color: TEXT });
        ctx.y -= 12;
      }
      ctx.y -= 3;
    }
    ctx.y -= 6;
    return;
  }
  if (s.kind === "stats") {
    const n = Math.max(1, Math.min(s.items.length, 4));
    const gap = 8;
    const w = (contentW - gap * (n - 1)) / n;
    for (let i = 0; i < s.items.length; i += n) {
      ensure(ctx, 48);
      s.items.slice(i, i + n).forEach((it, j) => {
        const x = ctx.margin + j * (w + gap);
        ctx.page.drawRectangle({ x, y: ctx.y - 38, width: w, height: 42, color: SUBTLE_FILL, borderColor: LINE, borderWidth: 0.6 });
        ctx.page.drawText(pdfSafe(it.value), { x: x + 8, y: ctx.y - 14, size: 13, font: ctx.bold, color: BRAND });
        ctx.page.drawText(wrap(it.label, ctx.font, 8, w - 16)[0] ?? "", { x: x + 8, y: ctx.y - 30, size: 8, font: ctx.font, color: MUTED });
      });
      ctx.y -= 50;
    }
    ctx.y -= 4;
    return;
  }
  // table
  const weights = s.columns.map((c) => c.width ?? 1);
  const totalW = weights.reduce((a, b) => a + b, 0);
  const widths = weights.map((w) => (w / totalW) * contentW);
  const size = s.columns.length > 9 ? 7 : 8;
  const lh = size + 2.5;
  const pad = 3;

  const drawHeaderRow = () => {
    const cells = s.columns.map((c, i) => wrap(c.label, ctx.bold, size, widths[i] - pad * 2));
    const h = Math.max(...cells.map((c) => c.length)) * lh + pad * 2;
    ensure(ctx, h + lh * 2);
    let x = ctx.margin;
    cells.forEach((lines, i) => {
      ctx.page.drawRectangle({ x, y: ctx.y - h, width: widths[i], height: h, color: BRAND, borderColor: WHITE, borderWidth: 0.4 });
      lines.forEach((l, k) => ctx.page.drawText(l, { x: x + pad, y: ctx.y - pad - size - k * lh + 1, size, font: ctx.bold, color: WHITE }));
      x += widths[i];
    });
    ctx.y -= h;
  };

  drawHeaderRow();
  if (!s.rows.length) {
    ensure(ctx, 18);
    ctx.page.drawText(pdfSafe(s.emptyText ?? "No records for the selected filters."), { x: ctx.margin + pad, y: ctx.y - 12, size: 8.5, font: ctx.italic, color: MUTED });
    ctx.y -= 22;
    return;
  }
  s.rows.forEach((row, ri) => {
    const style = s.rowStyles?.[ri] ?? "normal";
    const f = style === "normal" ? ctx.font : ctx.bold;
    const cells = row.map((v, i) => wrap(String(v ?? ""), f, size, widths[i] - pad * 2));
    const h = Math.max(1, ...cells.map((c) => c.length)) * lh + pad * 2;
    if (ctx.y - h < ctx.margin + FOOTER_SPACE) {
      newPage(ctx);
      drawHeaderRow();
    }
    let x = ctx.margin;
    const fill = style === "total" ? TOTAL_FILL : style === "subtotal" || style === "group" ? SUBTLE_FILL : ri % 2 ? rgb(0.973, 0.98, 0.988) : WHITE;
    cells.forEach((lines, i) => {
      ctx.page.drawRectangle({ x, y: ctx.y - h, width: widths[i], height: h, color: fill, borderColor: LINE, borderWidth: 0.4 });
      const align = s.columns[i]?.align ?? "left";
      lines.forEach((l, k) => {
        const tw = f.widthOfTextAtSize(l, size);
        const tx = align === "right" ? x + widths[i] - pad - tw : align === "center" ? x + (widths[i] - tw) / 2 : x + pad;
        ctx.page.drawText(l, { x: tx, y: ctx.y - pad - size - k * lh + 1, size, font: f, color: TEXT });
      });
      x += widths[i];
    });
    ctx.y -= h;
  });
  ctx.y -= 12;
}

function drawSignatories(ctx: Ctx) {
  const sigs = (ctx.spec.signatories ?? []).filter((s) => s.name || s.title);
  if (!sigs.length) return;
  ensure(ctx, 80);
  ctx.y -= 16;
  const contentW = ctx.width - ctx.margin * 2;
  const w = contentW / sigs.length;
  sigs.forEach((s, i) => {
    const x = ctx.margin + i * w;
    ctx.page.drawText(pdfSafe(`${s.label}:`), { x, y: ctx.y, size: 9, font: ctx.font, color: MUTED });
    ctx.page.drawLine({ start: { x, y: ctx.y - 34 }, end: { x: x + Math.min(200, w - 20), y: ctx.y - 34 }, thickness: 0.6, color: TEXT });
    ctx.page.drawText(pdfSafe(s.name), { x, y: ctx.y - 46, size: 9.5, font: ctx.bold, color: TEXT });
    ctx.page.drawText(pdfSafe(s.title), { x, y: ctx.y - 58, size: 8.5, font: ctx.font, color: MUTED });
  });
  ctx.y -= 70;
}

let logoBytesCache: ArrayBuffer | null = null;
async function loadLogo(): Promise<ArrayBuffer | null> {
  if (logoBytesCache) return logoBytesCache;
  try {
    const res = await fetch("/psu-logo.jpg");
    if (!res.ok) return null;
    logoBytesCache = await res.arrayBuffer();
    return logoBytesCache;
  } catch {
    return null;
  }
}

export async function buildPdf(spec: ReportSpec, logoBytes?: ArrayBuffer | Uint8Array | null): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(pdfSafe(spec.title));
  doc.setAuthor("Pangasinan State University — Pollution Control Management System");
  doc.setCreator("PSU PCMS");
  const landscape = spec.orientation === "landscape";
  const width = landscape ? 841.89 : 595.28;
  const height = landscape ? 595.28 : 841.89;
  const bytes = logoBytes === undefined ? await loadLogo() : logoBytes;
  const logo = bytes ? await doc.embedJpg(bytes) : null;
  const ctx: Ctx = {
    doc,
    page: doc.addPage([width, height]),
    y: 0,
    width,
    height,
    margin: 36,
    font: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
    logo,
    spec,
  };
  drawHeader(ctx);
  for (const s of spec.sections) drawSection(ctx, s);
  drawSignatories(ctx);

  const pages = doc.getPages();
  pages.forEach((p, i) => {
    const label = `Page ${i + 1} of ${pages.length}`;
    p.drawLine({ start: { x: ctx.margin, y: ctx.margin + 14 }, end: { x: width - ctx.margin, y: ctx.margin + 14 }, thickness: 0.5, color: LINE });
    p.drawText(pdfSafe(`PSU Pollution Control Management System · ${spec.generatedAt}`), { x: ctx.margin, y: ctx.margin + 2, size: 7.5, font: ctx.font, color: MUTED });
    p.drawText(label, { x: width - ctx.margin - ctx.font.widthOfTextAtSize(label, 7.5), y: ctx.margin + 2, size: 7.5, font: ctx.font, color: MUTED });
  });
  return doc.save();
}
