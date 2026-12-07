import "server-only";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import type { Block, Footnote } from "@/lib/types";
import { fnToken, shortId } from "@/lib/tokens";
import { makeBlock } from "@/lib/import/blocks";
import { escapeHtml, htmlToText } from "@/lib/import/html";
import type { ReadResult } from "@/lib/import/readers";

type Item = { str: string; x: number; y: number; size: number; width: number };
type Line = { text: string; x: number; y: number; size: number; page: number; right: number; edge?: number; note?: boolean; math?: boolean };

const require = createRequire(import.meta.url);

async function loadPdfjs() {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(require.resolve("pdfjs-dist/legacy/build/pdf.worker.mjs")).href;
  return pdfjs;
}

function median(values: number[]) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

const MARK_OPEN = "\u0001";
const MARK_CLOSE = "\u0002";

function itemsToLines(items: Item[], page: number): Line[] {
  const sorted = [...items].sort((a, b) => b.size - a.size || b.y - a.y);
  const groups: { y: number; size: number; items: Item[] }[] = [];
  for (const it of sorted) {
    const group = groups.find((g) => Math.abs(g.y - it.y) <= Math.max(2, g.size * 0.5) && (it.size >= g.size * 0.8 || Math.abs(g.y - it.y) <= g.size * 0.6));
    if (group) group.items.push(it);
    else groups.push({ y: it.y, size: it.size, items: [it] });
  }
  return groups
    .sort((a, b) => b.y - a.y)
    .map((g) => {
      const row = g.items.sort((a, b) => a.x - b.x);
      let text = "";
      let right = row[0].x;
      let math = 0;
      for (const it of row) {
        const small = it.size < g.size * 0.8;
        const raised = it.y > g.y + g.size * 0.2;
        if (small) math++;
        const space = it.x - right;
        const sep = text && space > it.size * 0.7 ? "\t" : space > it.size * 0.2 && !text.endsWith(" ") && !it.str.startsWith(" ") ? " " : "";
        if (small && raised && /^\s*(\d{1,2}|[*†‡§])\s*$/.test(it.str) && text) text += `${MARK_OPEN}${it.str.trim()}${MARK_CLOSE}`;
        else text += sep + it.str;
        right = Math.max(right, it.x + it.width);
      }
      const clean = text.replace(/[ \n\r]+/g, " ").replace(/ ?\t ?/g, "\t").trim();
      const symbolic = /[=∑∫√±×÷∏≤≥∞]/.test(clean) || clean.split(/\s/).every((w) => w.replace(/[\u0001\u0002]/g, "").length <= 2);
      return { text: clean, x: row[0].x, y: g.y, size: g.size, page, right, math: clean.length < 30 && (math > 0 || symbolic) && symbolic };
    })
    .filter((l) => l.text);
}

function splitColumns(lines: Line[], pageWidth: number): Line[] {
  const mid = pageWidth / 2;
  const left = lines.filter((l) => l.right <= mid + 10);
  const right = lines.filter((l) => l.x >= mid - 10);
  const spanning = lines.filter((l) => l.x < mid - 10 && l.right > mid + 10);
  if (left.length < 8 || right.length < 8 || spanning.length > lines.length * 0.4) return lines;
  const firstColumnY = Math.max(...left.map((l) => l.y), ...right.map((l) => l.y));
  const header = spanning.filter((l) => l.y > firstColumnY);
  const footer = spanning.filter((l) => l.y <= firstColumnY);
  return [...header, ...left, ...right, ...footer];
}

export async function readPdf(input: Buffer): Promise<ReadResult> {
  const pdfjs = await loadPdfjs();
  const task = pdfjs.getDocument({ data: new Uint8Array(input), disableFontFace: true, useSystemFonts: false, verbosity: 0 });
  const doc = await task.promise;
  const pages: Line[][] = [];
  let imageCount = 0;
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    const items: Item[] = [];
    for (const raw of content.items) {
      if (!("str" in raw) || !raw.str.trim()) continue;
      const [a, b, , , e, f] = raw.transform as number[];
      items.push({ str: raw.str, x: e, y: f, size: Math.round(Math.hypot(a, b) * 10) / 10 || raw.height, width: raw.width });
    }
    const ops = await page.getOperatorList();
    imageCount += ops.fnArray.filter((fn) => fn === pdfjs.OPS.paintImageXObject).length;
    const lines = splitColumns(itemsToLines(items, p), viewport.width);
    for (const line of lines) {
      const peers = lines.filter((o) => Math.abs(o.x - line.x) < 40);
      line.edge = Math.max(...peers.map((o) => o.right));
    }
    const pageSize = median(lines.map((l) => l.size));
    const bodyLines = lines.filter((l) => !l.math && l.y > viewport.height * 0.12);
    const lowestBody = Math.min(...bodyLines.map((l) => l.y));
    for (const line of lines) {
      const low = line.y < viewport.height * 0.18;
      const isolated = line.y <= lowestBody && /^(\d{1,2}|[*†‡§])\s+\S/.test(line.text);
      line.note = low && (line.size < pageSize * 0.86 || isolated);
    }
    pages.push(lines);
  }
  await task.destroy();

  const all = pages.flat();
  if (!all.length) {
    return { blocks: [], images: [], equations: [], footnotes: [], warnings: ["This PDF has no text layer (it is probably scanned). Run it through OCR or import the Word file instead."] };
  }

  const repeated = new Map<string, number>();
  for (const pageLines of pages) {
    const edge = [...pageLines.slice(0, 2), ...pageLines.slice(-2)];
    for (const l of new Set(edge.map((x) => x.text.replace(/\d+/g, "#")))) repeated.set(l, (repeated.get(l) ?? 0) + 1);
  }
  const isRunning = (l: Line) => pages.length > 2 && (repeated.get(l.text.replace(/\d+/g, "#")) ?? 0) >= Math.max(2, pages.length * 0.5);
  const isPageNumber = (l: Line) => /^(page\s*)?\d{1,4}(\s*(of|\/)\s*\d{1,4})?$/i.test(l.text);

  const bodySize = median(all.map((l) => l.size));
  const gaps: number[] = [];
  for (let i = 1; i < all.length; i++) if (all[i].page === all[i - 1].page && all[i - 1].y > all[i].y) gaps.push(all[i - 1].y - all[i].y);
  gaps.sort((a, b) => a - b);
  const lineGap = gaps[Math.floor(gaps.length * 0.25)] || bodySize * 1.2;

  let titled = false;
  let mathCount = 0;
  let tablesBuilt = 0;
  const footnotes: Footnote[] = [];
  const noteIds = new Map<string, string>();
  const stripMarks = (t: string) => t.replace(/\u0001[^\u0002]*\u0002/g, "");
  const markHtml = (t: string) => escapeHtml(t).replace(/\u0001([^\u0002]*)\u0002/g, (_, n: string) => `${MARK_OPEN}${n}${MARK_CLOSE}`);
  const blocks: Block[] = [];
  let buffer: Line[] = [];
  let skipped = 0;
  const flush = () => {
    if (!buffer.length) return;
    let text = "";
    for (const l of buffer) {
      if (/[A-Za-z]-$/.test(text) && /^[a-z]/.test(l.text)) text = text.slice(0, -1) + l.text;
      else text += (text ? " " : "") + l.text;
    }
    const size = Math.max(...buffer.map((l) => l.size));
    const heading = size >= bodySize * 1.15 && text.length < 160 && buffer.length <= 3;
    const level = size >= bodySize * 1.6 ? 1 : size >= bodySize * 1.3 ? 1 : 2;
    const note = buffer.every((l) => l.note);
    const math = buffer.every((l) => l.math);
    if (math) {
      if (blocks.at(-1)?.kind !== "pdf-math") {
        mathCount++;
        blocks.push({ ...makeBlock("ignore", escapeHtml(text)), kind: "pdf-math" });
      } else {
        const last = blocks.at(-1)!;
        last.text += " " + text;
        last.html += " " + escapeHtml(text);
      }
      buffer = [];
      return;
    }
    if (note) {
      const m = text.match(/^(\d{1,2}|[*†‡§])\s+([\s\S]+)$/);
      if (m) {
        const id = shortId("fn");
        footnotes.push({ id, html: escapeHtml(stripMarks(m[2])) });
        noteIds.set(m[1], id);
      } else blocks.push(makeBlock("ignore", escapeHtml(stripMarks(text))));
      buffer = [];
      return;
    }
    if (!titled && buffer[0].page === 1 && blocks.length === 0 && text.length < 300 && !/^(abstract|keywords?)\b/i.test(text)) {
      titled = true;
      blocks.push(makeBlock("title", escapeHtml(stripMarks(text))));
      buffer = [];
      return;
    }
    blocks.push(makeBlock(heading ? "heading" : "paragraph", markHtml(text), heading ? level : 0));
    buffer = [];
  };

  all.forEach((line) => {
    if (isRunning(line) || isPageNumber(line)) {
      skipped++;
      return;
    }
    const prev = buffer[buffer.length - 1];
    if (prev) {
      const samePage = prev.page === line.page;
      const gap = samePage ? prev.y - line.y : lineGap;
      const sizeChange = Math.abs(prev.size - line.size) > bodySize * 0.12;
      const endedShort = prev.right < (prev.edge ?? prev.right) * 0.82;
      const newPara = gap > lineGap * 1.45 || gap < 0 || sizeChange || endedShort || prev.note !== line.note || prev.math !== line.math;
      const listStart = /^(\[\d+\]|\d+(\.\d+)*\.?\s+[A-Z]|[•▪◦-]\s|(abstract|keywords?|key words)\b)/i.test(line.text);
      if (newPara || listStart) flush();
    }
    buffer.push(line);
  });
  flush();

  const assembled: Block[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    assembled.push(b);
    if (!/^table\s*\d+/i.test(b.text)) continue;
    const rows: string[][] = [];
    let j = i + 1;
    while (j < blocks.length && blocks[j].role === "paragraph" && blocks[j].text.length < 90 && !/[.:]$/.test(blocks[j].text) && !/^(figure|fig\.|table)\s*\d/i.test(blocks[j].text)) {
      rows.push(blocks[j].html.split("\t").map((c) => htmlToText(c).trim()).filter(Boolean));
      j++;
    }
    const width = Math.max(0, ...rows.map((r) => r.length));
    if (rows.length < 2 || width < 2) continue;
    const cells = rows.map((r) => {
      if (r.length >= width) return r;
      const words = r.join(" ").split(" ");
      if (words.length < width) return [...r, ...Array(width - r.length).fill("")];
      return [words.slice(0, words.length - width + 1).join(" "), ...words.slice(words.length - width + 1)];
    });
    const [head, ...body] = cells;
    const tr = (r: string[], tag: string) => `<tr>${r.map((c) => `<${tag}>${escapeHtml(c)}</${tag}>`).join("")}</tr>`;
    assembled.push(makeBlock("table", `<table><thead>${tr(head, "th")}</thead><tbody>${body.map((r) => tr(r, "td")).join("")}</tbody></table>`));
    tablesBuilt++;
    i = j - 1;
  }
  blocks.splice(0, blocks.length, ...assembled);
  for (const b of blocks) {
    if (b.role !== "table") {
      b.text = b.text.replace(/\t/g, " ");
      b.html = b.html.replace(/\t/g, " ");
    }
    if (!b.html.includes(MARK_OPEN)) continue;
    b.html = b.html.replace(/\u0001([^\u0002]*)\u0002/g, (_, n: string) => (noteIds.has(n) ? fnToken(noteIds.get(n)!) : `<sup>${n}</sup>`));
    b.text = stripMarks(b.text);
  }
  for (const b of blocks) if (b.kind === "pdf-math") delete b.kind;
  const warnings = ["PDF import rebuilds paragraphs from the text layout. Check headings, tables and equations carefully in the review."];
  if (imageCount) warnings.push(`${imageCount} image(s) in the PDF were not imported. Add figures in the Manuscript step.`);
  if (skipped) warnings.push(`${skipped} running header, footer or page-number line(s) were left out.`);
  if (mathCount) warnings.push(`${mathCount} equation(s) could not be read from the PDF layout and were set to Ignore. Re-type them with the equation editor in the Manuscript step.`);
  if (tablesBuilt) warnings.push(`${tablesBuilt} table(s) were rebuilt from the page layout. Check merged cells and column alignment.`);
  if (footnotes.length) warnings.push(`${footnotes.length} footnote(s) were recognised at the foot of the page. Check them in the Manuscript step.`);
  return { blocks, images: [], equations: [], footnotes, warnings };
}
