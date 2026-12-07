import "server-only";
import type { Block, Declarations, Equation, Footnote, Reference } from "@/lib/types";
import type { ReadResult } from "@/lib/import/readers";
import { makeBlock } from "@/lib/import/blocks";
import { escapeHtml, htmlToText, sanitizeBlock, sanitizeInline } from "@/lib/import/html";
import { latexToMathml } from "@/lib/math";
import { fnToken, mathToken, shortId } from "@/lib/tokens";
import { ImportError, attr, child, children, find, findAll, kids, parseXml, tagOf, textOf, isText, serializeMath, type XNode } from "@/lib/import/jats-xml";
import { readFront, isArticle, type JatsFront } from "@/lib/import/jats-front";
import { readDeclarations, readReferences } from "@/lib/import/jats-back";

export { ImportError };
export type JatsResult = ReadResult & { front: JatsFront; declarations: Partial<Declarations>; references: Reference[] };

const INLINE_TAG: Record<string, string> = { bold: "b", italic: "i", underline: "u", sup: "sup", sub: "sub" };
const BLOCK_TAGS = new Set(["list", "table-wrap", "fig", "disp-formula", "disp-quote", "boxed-text", "def-list", "preformat", "code", "table-wrap-group", "fig-group", "array"]);

class Reader {
  blocks: Block[] = [];
  equations: Equation[] = [];
  footnotes: Footnote[] = [];
  warnings: string[] = [];
  private fnIds = new Map<string, string>();

  constructor(private fns: Map<string, XNode>) {}

  equation(node: XNode, display: boolean) {
    const math = find({ wrap: [node] }, "mml:math") ?? find({ wrap: [node] }, "math");
    const tex = textOf(find({ wrap: [node] }, "tex-math"))
      .replace(/^[\s\S]*\\begin\{document\}|\\end\{document\}[\s\S]*$/g, "")
      .replace(/^\s*(\$\$?|\\\[|\\\()|(\$\$?|\\\]|\\\))\s*$/g, "")
      .trim();
    let mathml = math ? serializeMath(math, display) : "";
    if (!mathml && tex) {
      const converted = latexToMathml(tex, display);
      if (converted.error) this.warnings.push(`An equation couldn’t be converted from TeX: ${converted.error}`);
      mathml = converted.mathml;
    }
    if (!mathml) return "";
    const id = shortId("eq");
    this.equations.push({ id, mathml, latex: tex.slice(0, 20000), display });
    return mathToken(id);
  }

  footnote(rid: string) {
    const known = this.fnIds.get(rid);
    if (known) return fnToken(known);
    const fn = this.fns.get(rid);
    if (!fn) return "";
    const id = shortId("fn");
    this.fnIds.set(rid, id);
    const html = children(fn, "p").map((p) => this.inline(kids(p))).join("<br>") || this.inline(kids(fn).filter((k) => tagOf(k) !== "label"));
    this.footnotes.push({ id, html: sanitizeInline(html) });
    return fnToken(id);
  }

  inline(nodes: XNode[]): string {
    return nodes.map((n) => this.inlineNode(n)).join("");
  }

  inlineNode(n: XNode): string {
    if (isText(n)) return escapeHtml(String(n["#text"]));
    const tag = tagOf(n);
    if (INLINE_TAG[tag]) return `<${INLINE_TAG[tag]}>${this.inline(kids(n))}</${INLINE_TAG[tag]}>`;
    if (tag === "ext-link" || tag === "uri") {
      const href = attr(n, "xlink:href") || textOf(n);
      const inner = this.inline(kids(n));
      return /^(https?:|mailto:)/i.test(href) ? `<a href="${escapeHtml(href)}">${inner}</a>` : inner;
    }
    if (tag === "xref" && attr(n, "ref-type") === "fn") return this.footnote(attr(n, "rid").split(/\s+/)[0]);
    if (tag === "inline-formula") return this.equation(n, false);
    if (tag === "mml:math" || tag === "math") return this.equation({ wrap: [n] }, false);
    if (tag === "fn") {
      const id = attr(n, "id") || shortId("jfn");
      this.fns.set(id, n);
      return this.footnote(id);
    }
    if (tag === "break") return "<br>";
    if (tag === "inline-graphic") {
      this.warnings.push("An inline graphic was skipped because image files aren’t included in XML.");
      return "";
    }
    if (tag === "label" || tag === "alt-text") return "";
    return this.inline(kids(n));
  }

  push(role: Block["role"], html: string, level = 0) {
    if (role === "list" || role === "table" || role === "equation" || htmlToText(html)) this.blocks.push(makeBlock(role, html, level));
  }

  caption(n: XNode, fallback: string) {
    const label = textOf(child(n, "label")).replace(/[.:]$/, "") || fallback;
    const cap = child(n, "caption");
    const body = cap ? [child(cap, "title"), ...children(cap, "p")].filter(Boolean).map((p) => this.inline(kids(p!))).join(" ") : "";
    return body ? `${escapeHtml(label)}: ${body}` : "";
  }

  table(n: XNode): string {
    const cell = (c: XNode) => {
      const span = ["colspan", "rowspan"].map((a) => (/^\d{1,3}$/.test(attr(c, a)) ? ` ${a}="${attr(c, a)}"` : "")).join("");
      return `<${tagOf(c)}${span}>${children(c, "p").length ? children(c, "p").map((p) => this.inline(kids(p))).join("<br>") : this.inline(kids(c))}</${tagOf(c)}>`;
    };
    const rows = (sec: XNode) => findAll(sec, "tr").map((tr) => `<tr>${kids(tr).filter((k) => ["td", "th"].includes(tagOf(k))).map(cell).join("")}</tr>`).join("");
    const head = child(n, "thead");
    const bodies = [...children(n, "tbody"), ...(head || children(n, "tbody").length ? [] : [n])];
    return sanitizeBlock(`<table>${head ? `<thead>${rows(head)}</thead>` : ""}<tbody>${bodies.map(rows).join("")}</tbody></table>`);
  }

  list(n: XNode): string {
    const ordered = !["bullet", "simple", ""].includes(attr(n, "list-type"));
    const items = children(n, "list-item").map((li) => {
      const parts = kids(li).map((k) => (tagOf(k) === "list" ? this.list(k) : tagOf(k) === "p" ? this.inline(kids(k)) : tagOf(k) === "label" ? "" : this.inlineNode(k)));
      return `<li>${parts.filter((p) => p.trim()).join("<br>")}</li>`;
    });
    const tag = ordered ? "ol" : "ul";
    return `<${tag}>${items.join("")}</${tag}>`;
  }

  block(n: XNode, level: number) {
    const tag = tagOf(n);
    if (tag === "list") this.push("list", sanitizeBlock(this.list(n)));
    else if (tag === "disp-formula") {
      const token = this.equation(n, true);
      if (token) this.push("equation", token);
    } else if (tag === "table-wrap") {
      this.push("caption", sanitizeInline(this.caption(n, "Table")));
      const table = find(n, "table");
      if (table) this.push("table", this.table(table));
      else this.warnings.push(`${textOf(child(n, "label")) || "A table"} is an image in the XML and was skipped.`);
      const foot = child(n, "table-wrap-foot");
      if (foot) this.push("paragraph", sanitizeInline(this.inline(kids(foot))));
    } else if (tag === "fig") {
      const label = textOf(child(n, "label")) || "A figure";
      const graphic = find(n, "graphic");
      this.warnings.push(`${label}${graphic ? ` (${attr(graphic, "xlink:href") || "graphic"})` : ""} isn’t included in the XML. Its caption is kept as a paragraph: add the image in the Manuscript step and mark the caption.`);
      this.push("paragraph", sanitizeInline(this.caption(n, "Figure")));
    } else if (tag === "def-list") {
      for (const item of children(n, "def-item")) this.push("paragraph", sanitizeInline(`<b>${this.inline(kids(child(item, "term") ?? {}))}</b>: ${this.inline(kids(child(item, "def") ?? {}))}`));
    } else if (tag === "preformat" || tag === "code") this.push("paragraph", escapeHtml(textOf(n)));
    else this.flow(kids(n), level);
  }

  paragraph(n: XNode, level: number) {
    let run: XNode[] = [];
    const flush = () => {
      const html = sanitizeInline(this.inline(run));
      run = [];
      this.push("paragraph", html);
    };
    for (const k of kids(n)) {
      if (BLOCK_TAGS.has(tagOf(k))) {
        flush();
        this.block(k, level);
      } else run.push(k);
    }
    flush();
  }

  flow(nodes: XNode[], level: number) {
    for (const n of nodes) {
      const tag = tagOf(n);
      if (tag === "sec") {
        if (attr(n, "sec-type") === "references-display") continue;
        const label = textOf(child(n, "label"));
        const title = child(n, "title");
        const html = sanitizeInline(`${label ? `${escapeHtml(label)} ` : ""}${title ? this.inline(kids(title)) : ""}`);
        if (htmlToText(html)) this.push("heading", html, Math.min(level, 3));
        this.flow(kids(n).filter((k) => !["title", "label"].includes(tagOf(k))), htmlToText(html) ? level + 1 : level);
      } else if (tag === "p") this.paragraph(n, level);
      else if (BLOCK_TAGS.has(tag)) this.block(n, level);
      else if (tag === "title" && level > 1) this.push("paragraph", sanitizeInline(`<b>${this.inline(kids(n))}</b>`));
      else if (!isText(n) && !["label", "title", "ref-list", "fn-group", "sec-meta"].includes(tag)) this.flow(kids(n), level);
    }
  }
}

export function looksLikeJats(source: string) {
  return /<article[\s>]/.test(source.slice(0, 5000));
}

export function readJats(source: string): JatsResult {
  const root = parseXml(source).find((n) => !isText(n) && isArticle(n));
  if (!root) throw new ImportError("This XML isn’t a JATS article. The root element must be <article>.");
  const back = child(root, "back");
  const body = child(root, "body");
  const fns = new Map<string, XNode>();
  for (const fn of [...findAll(back, "fn"), ...findAll(body, "fn")]) if (attr(fn, "id")) fns.set(attr(fn, "id"), fn);
  const reader = new Reader(fns);
  if (body) reader.flow(kids(body), 1);
  const used = new Set(findAll(root, "xref").filter((x) => attr(x, "ref-type") === "fn").flatMap((x) => attr(x, "rid").split(/\s+/)));
  for (const sub of children(root, "sub-article")) reader.warnings.push(`A sub-article (${attr(sub, "article-type") || "translation"}) was skipped.`);
  const meta = find(child(root, "front"), "article-meta");
  return {
    blocks: reader.blocks,
    images: [],
    warnings: [...new Set(reader.warnings)],
    equations: reader.equations,
    footnotes: reader.footnotes,
    front: readFront(root),
    declarations: readDeclarations(meta, back, used),
    references: readReferences(child(back, "ref-list") ?? back),
  };
}
