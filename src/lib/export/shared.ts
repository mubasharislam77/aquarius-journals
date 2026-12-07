import type { ArticleDTO, BodyBlock, Footnote, Reference, SupplementDTO } from "@/lib/types";
import { footnoteOrder } from "@/lib/tokens";
import { firstFamily } from "@/lib/references/format";

export function escXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const NAMED: Record<string, string> = { nbsp: "#160", ndash: "#8211", mdash: "#8212", hellip: "#8230", rsquo: "#8217", lsquo: "#8216", rdquo: "#8221", ldquo: "#8220", copy: "#169", reg: "#174" };

export function xmlSafeEntities(html: string) {
  return html.replace(/&([a-z]+);/gi, (m, name: string) => {
    if (["amp", "lt", "gt", "quot", "apos"].includes(name)) return m;
    return NAMED[name] ? `&${NAMED[name]};` : "";
  }).replace(/&(?!(#\d+|#x[0-9a-f]+|[a-z]+);)/gi, "&amp;");
}

export type CiteTarget = (refIndex: number, text: string) => string;

function expandRange(spec: string) {
  const nums: number[] = [];
  for (const part of spec.split(/\s*,\s*/)) {
    const range = part.match(/^(\d+)\s*[-–]\s*(\d+)$/);
    if (range) {
      const [a, b] = [Number(range[1]), Number(range[2])];
      if (b >= a && b - a < 50) for (let n = a; n <= b; n++) nums.push(n);
    } else if (/^\d+$/.test(part)) nums.push(Number(part));
  }
  return nums;
}

export function linkCitations(html: string, refs: Reference[], target: CiteTarget) {
  if (!refs.length) return html;
  const families = refs.map((r) => firstFamily(r).toLowerCase());
  let out = html.replace(/\[(\d+(?:\s*[-–,]\s*\d+)*)\]/g, (whole, spec: string) => {
    const parts = spec.split(/(\s*,\s*)/);
    let linked = false;
    const out = parts.map((part) => {
      const first = expandRange(part.trim())[0];
      if (!first || first > refs.length) return part;
      linked = true;
      return target(first - 1, part.trim());
    });
    return linked ? `[${out.join("")}]` : whole;
  });
  out = out.replace(/\(([^()<>]{3,200}?\b(?:19|20)\d{2}[a-z]?[^()<>]*)\)/g, (whole, inner: string) => {
    let linked = false;
    const parts = inner.split(/(?<!&[a-z]+|&#\d+);\s*/).map((part) => {
      const year = part.match(/\b((?:19|20)\d{2}[a-z]?)\b/)?.[1];
      if (!year) return part;
      const lower = part.toLowerCase();
      const index = refs.findIndex((r, i) => families[i] && lower.includes(families[i]) && r.year === year);
      if (index < 0) return part;
      linked = true;
      return target(index, part);
    });
    return linked ? `(${parts.join("; ")})` : whole;
  });
  return out;
}

export function citedReferenceIndexes(article: ArticleDTO) {
  const cited = new Set<number>();
  const html = article.body.map((b) => b.html).join(" ");
  linkCitations(html, article.references, (i) => {
    cited.add(i);
    return "";
  });
  for (const m of html.matchAll(/\[(\d+(?:\s*[-–,]\s*\d+)*)\]/g)) {
    expandRange(m[1]).forEach((n) => n >= 1 && n <= article.references.length && cited.add(n - 1));
  }
  return cited;
}

export type Figure = { block: BodyBlock; caption: string; label: string; id: string };
export type Prepared = {
  items: (BodyBlock & { caption?: string; label?: string; xmlId?: string })[];
};

const CAPTION_LABEL = /^((figure|fig\.|table|chart|plate)\s*\d+[a-z]?)\s*[:.\-—–]\s*/i;

export function prepareBody(body: BodyBlock[]): Prepared {
  const used = new Set<number>();
  let fig = 0;
  let tab = 0;
  const items: Prepared["items"] = [];
  body.forEach((block, i) => {
    if (used.has(i)) return;
    if (block.role === "image" || block.role === "table") {
      const isFig = block.role === "image";
      const neighbours = isFig ? [i + 1, i - 1] : [i - 1, i + 1];
      const capIndex = neighbours.find((n) => body[n]?.role === "caption" && !used.has(n) && (n > i || !items.some((it) => it.id === body[n].id)));
      let caption = "";
      let label = isFig ? `Figure ${++fig}` : `Table ${++tab}`;
      if (capIndex !== undefined) {
        used.add(capIndex);
        if (capIndex < i) items.splice(items.findIndex((it) => it.id === body[capIndex].id), 1);
        const html = body[capIndex].html;
        const match = body[capIndex].text.match(CAPTION_LABEL);
        if (match) label = match[1].replace(/^fig\./i, "Figure");
        caption = match ? html.replace(/^(<[^>]+>)*\s*(figure|fig\.|table|chart|plate)\s*\d+[a-z]?\s*[:.\-—–]\s*/i, "$1") : html;
      }
      items.push({ ...block, caption, label, xmlId: isFig ? `fig-${fig}` : `table-${tab}` });
      return;
    }
    items.push(block);
  });
  return { items };
}

export function pageRange(article: ArticleDTO) {
  if (article.fpage) return `${article.fpage}${article.lpage ? `–${article.lpage}` : ""}`;
  return article.elocationId ? article.elocationId : "";
}

export function authorName(a: { given: string; surname: string }) {
  return [a.given, a.surname].filter(Boolean).join(" ");
}

export function uniqueAffiliations(article: ArticleDTO) {
  const list: string[] = [];
  for (const a of article.authors) if (a.affiliation && !list.includes(a.affiliation)) list.push(a.affiliation);
  return list;
}

export type ExportOptions = {
  assetTypes?: Map<string, string>;
  supplements?: SupplementDTO[];
  supplementHref?: (s: SupplementDTO) => string;
  logoSrc?: string;
  fontFaces?: string;
};

const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/jpg": "jpg", "image/gif": "gif", "image/webp": "webp", "image/svg+xml": "svg", "image/tiff": "tif", "image/bmp": "bmp" };
export const extFor = (contentType: string) => EXT[contentType] ?? contentType.split("/").pop()?.replace(/[^a-z0-9]/gi, "").slice(0, 5) ?? "bin";
export const figureFile = (xmlId: string, contentType: string) => `figures/${xmlId}.${extFor(contentType)}`;
export const supplementFile = (s: SupplementDTO, index: number) => `supplementary/${String(index + 1).padStart(2, "0")}-${s.name.replace(/[^\w.\-]+/g, "_").slice(-80)}`;

export function noteNumbers(article: ArticleDTO) {
  const order = footnoteOrder(article.body.map((b) => b.html));
  const notes = order.map((id) => article.footnotes.find((f) => f.id === id)).filter((f): f is Footnote => !!f);
  return { order: notes.map((n) => n.id), notes };
}

export function displayEquationNumbers(article: ArticleDTO) {
  let n = 0;
  const map = new Map<string, number>();
  for (const b of article.body) {
    const id = b.role === "equation" ? b.html.match(/⟦m:([^⟧]+)⟧/)?.[1] : undefined;
    if (id) map.set(id, ++n);
  }
  return map;
}

export function prefixMathml(mathml: string, display: boolean) {
  return mathml
    .replace(/^\s*<math\b[^>]*>/, `<mml:math${display ? ' display="block"' : ""}>`)
    .replace(/<\/math>\s*$/, "</mml:math>")
    .replace(/<(\/?)(?!mml:)([a-zA-Z][\w-]*)/g, "<$1mml:$2")
    .replace(/\s(class|style|xmlns(:\w+)?)="[^"]*"/g, "");
}
