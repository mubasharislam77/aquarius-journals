const INLINE_TAGS: Record<string, string> = {
  b: "b",
  strong: "b",
  i: "i",
  em: "i",
  u: "u",
  sup: "sup",
  sub: "sub",
  br: "br",
  a: "a",
};

const BLOCK_TAGS: Record<string, string> = {
  ...INLINE_TAGS,
  ul: "ul",
  ol: "ol",
  li: "li",
  table: "table",
  thead: "thead",
  tbody: "tbody",
  tfoot: "tfoot",
  tr: "tr",
  th: "th",
  td: "td",
};

const VOID = new Set(["br", "img", "hr", "input", "meta", "link", "col"]);

export function decodeEntities(input: string) {
  return input
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

export function escapeHtml(input: string) {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function htmlToText(html: string) {
  return decodeEntities(
    html
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<\/(p|li|td|th|tr)>/gi, " ")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/\s+/g, " ")
    .trim();
}

function attr(attrs: string, name: string) {
  const match = attrs.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return match ? (match[2] ?? match[3] ?? match[4] ?? "") : "";
}

function clean(html: string, allowed: Record<string, string>) {
  const stripped = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|iframe|object|embed)[^>]*\/?>/gi, "");
  return stripped
    .replace(/<(\/?)([a-zA-Z0-9]+)([^>]*)>/g, (_, close: string, rawTag: string, attrs: string) => {
      const tag = allowed[rawTag.toLowerCase()];
      if (!tag) return rawTag.toLowerCase() === "p" && close ? " " : "";
      if (close) return tag === "br" ? "" : `</${tag}>`;
      if (tag === "br") return "<br>";
      if (tag === "a") {
        const href = attr(attrs, "href");
        return /^(https?:|mailto:)/i.test(href) ? `<a href="${escapeHtml(decodeEntities(href))}">` : "<a>";
      }
      if (tag === "td" || tag === "th") {
        const span = ["colspan", "rowspan"]
          .map((n) => [n, attr(attrs, n)] as const)
          .filter(([, v]) => /^\d{1,3}$/.test(v))
          .map(([n, v]) => ` ${n}="${v}"`)
          .join("");
        return `<${tag}${span}>`;
      }
      return `<${tag}>`;
    })
    .replace(/<a>([\s\S]*?)<\/a>/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

export function sanitizeInline(html: string) {
  return clean(html, INLINE_TAGS);
}

export function sanitizeBlock(html: string) {
  return clean(html, BLOCK_TAGS);
}

export function textToInline(text: string) {
  return escapeHtml(text).replace(/\n/g, "<br>");
}

export type TopElement = { tag: string; outer: string; inner: string };

export function splitTopLevel(html: string): TopElement[] {
  const out: TopElement[] = [];
  const tagRe = /<(\/?)([a-zA-Z0-9]+)([^>]*?)(\/?)>/g;
  let depth = 0;
  let start = -1;
  let rootTag = "";
  let innerStart = 0;
  let match: RegExpExecArray | null;
  while ((match = tagRe.exec(html))) {
    const [full, close, rawTag, , selfClose] = match;
    const tag = rawTag.toLowerCase();
    const isVoid = VOID.has(tag) || selfClose === "/";
    if (depth === 0 && !close) {
      if (isVoid) {
        out.push({ tag, outer: full, inner: "" });
        continue;
      }
      start = match.index;
      rootTag = tag;
      innerStart = match.index + full.length;
      depth = 1;
      continue;
    }
    if (isVoid) continue;
    if (close) {
      depth -= 1;
      if (depth === 0 && start >= 0) {
        out.push({
          tag: rootTag,
          outer: html.slice(start, match.index + full.length),
          inner: html.slice(innerStart, match.index),
        });
        start = -1;
      }
    } else {
      depth += 1;
    }
  }
  return out;
}
