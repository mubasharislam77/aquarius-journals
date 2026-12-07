import type { BodyBlock } from "@/lib/types";

const NUMBER = /^(\d+(?:\.\d+)*)(\.?)(?:\s|&nbsp;| )+/;
const LEAD = /^((?:<[^>]+>|\s|&nbsp;)*)/;
const UNNUMBERED = /^(abstract|acknowledg|references?\b|bibliography|appendix|appendices|declarations?|conflicts? of interest|competing interests?|funding|data availability|author(s|s’|s')? contributions?|supplementary|nomenclature|abbreviations)/i;

export type HeadingStyle = "numbered" | "unnumbered";
export type OutlineRow = { id: string; level: number; before: string; after: string; changed: boolean; skipped: boolean };

const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const levelOf = (b: BodyBlock) => Math.max(1, Math.min(b.level || 1, 3));

export function stripNumber(html: string) {
  const lead = html.match(LEAD)?.[1] ?? "";
  const rest = html.slice(lead.length);
  const m = rest.match(NUMBER);
  if (!m) return { html, number: "" };
  const cleaned = (lead + rest.slice(m[0].length)).replace(/<(b|i|u|strong|em)>\s*<\/\1>/g, "");
  return { html: cleaned, number: m[1] + m[2] };
}

export function detectNumbering(body: BodyBlock[]) {
  const headings = body.filter((b) => b.role === "heading" && text(b.html));
  const numbered = headings.filter((b) => stripNumber(b.html).number).length;
  const style: HeadingStyle = headings.length && numbered * 2 >= headings.length ? "numbered" : "unnumbered";
  const trailingDot = headings.some((b) => levelOf(b) === 1 && /\.$/.test(stripNumber(b.html).number)) || !numbered;
  return { total: headings.length, numbered, style, trailingDot };
}

export function renumber(body: BodyBlock[], style: HeadingStyle, options: { skipBackMatter: boolean; trailingDot: boolean }) {
  const counters = [0, 0, 0];
  const rows: OutlineRow[] = [];
  const next = body.map((b) => {
    if (b.role !== "heading" || !text(b.html)) return b;
    const level = levelOf(b);
    const bare = stripNumber(b.html).html;
    const skipped = style === "numbered" && options.skipBackMatter && UNNUMBERED.test(text(bare));
    let html = bare;
    if (style === "numbered" && !skipped) {
      for (let i = 0; i < level - 1; i++) counters[i] ||= 1;
      counters[level - 1] += 1;
      for (let i = level; i < counters.length; i++) counters[i] = 0;
      const label = counters.slice(0, level).join(".") + (level === 1 && options.trailingDot ? "." : "");
      const lead = bare.match(LEAD)?.[1] ?? "";
      html = `${lead}${label} ${bare.slice(lead.length)}`;
    }
    const changed = html !== b.html;
    rows.push({ id: b.id, level, before: text(b.html), after: text(html), changed, skipped });
    return changed ? { ...b, html } : b;
  });
  return { body: next, rows, changes: rows.filter((r) => r.changed).length };
}
