import type { Block, BlockRole } from "@/lib/types";
import { htmlToText, sanitizeBlock, sanitizeInline, splitTopLevel } from "@/lib/import/html";
import { ONLY_MATH_TOKEN } from "@/lib/tokens";

let counter = 0;
export function blockId() {
  counter = (counter + 1) % 1_000_000;
  return `b${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function makeBlock(role: BlockRole, html: string, level = 0, assetId?: string): Block {
  return { id: blockId(), role, level, html, text: htmlToText(html), ...(assetId ? { assetId } : {}) };
}

function tableCells(tableHtml: string) {
  return [...tableHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => c[1]));
}

function isLayoutTable(tableHtml: string) {
  const rows = tableCells(tableHtml);
  const cells = rows.flat();
  if (!cells.length) return false;
  if (cells.length === 1) return true;
  if (cells.some((c) => /^\s*(<[^>]+>\s*)*(abstract|keywords?|key words|article info|article history)\b/i.test(htmlToText(c)))) return true;
  const maxCols = Math.max(...rows.map((r) => r.length));
  return maxCols === 1 && cells.some((c) => htmlToText(c).length > 300);
}

function flattenTable(tableHtml: string): Block[] {
  return tableCells(tableHtml)
    .flat()
    .flatMap((cell) => {
      const parts = /<p[\s>]/.test(cell) ? [...cell.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1]) : [cell];
      return parts.map((p) => sanitizeInline(p)).filter((p) => htmlToText(p));
    })
    .map((html) => makeBlock("paragraph", html));
}

export function htmlToBlocks(html: string, displayMath: Set<string> = new Set()): Block[] {
  const blocks: Block[] = [];
  for (const el of splitTopLevel(html)) {
    if (/^<h1[^>]*class="[^"]*\bdoc-title\b/.test(el.outer)) {
      const inner = sanitizeInline(el.inner);
      if (htmlToText(inner)) blocks.push(makeBlock("title", inner));
      continue;
    }
    const heading = el.tag.match(/^h([1-6])$/);
    if (heading) {
      const inner = sanitizeInline(el.inner);
      if (htmlToText(inner)) blocks.push(makeBlock("heading", inner, Math.min(Number(heading[1]), 3)));
      continue;
    }
    if (el.tag === "ul" || el.tag === "ol") {
      const list = sanitizeBlock(el.outer);
      if (htmlToText(list)) blocks.push(makeBlock("list", list));
      continue;
    }
    if (el.tag === "table") {
      if (isLayoutTable(el.outer)) blocks.push(...flattenTable(el.outer));
      else blocks.push(makeBlock("table", sanitizeBlock(el.outer)));
      continue;
    }
    const images = [...el.outer.matchAll(/<img[^>]*src="asset:(\d+)"[^>]*>/g)];
    for (const img of images) blocks.push(makeBlock("image", "", 0, `pending:${img[1]}`));
    const inner = sanitizeInline(el.tag === "img" ? "" : el.inner);
    if (!htmlToText(inner)) continue;
    const math = inner.match(ONLY_MATH_TOKEN);
    blocks.push(makeBlock(math && displayMath.has(math[1]) ? "equation" : "paragraph", inner));
  }
  return blocks;
}
