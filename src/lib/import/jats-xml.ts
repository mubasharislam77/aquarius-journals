import { XMLParser, XMLValidator } from "fast-xml-parser";
import { escapeHtml } from "@/lib/import/html";

export type XNode = Record<string, unknown>;

export class ImportError extends Error {}

const parser = new XMLParser({
  preserveOrder: true,
  ignoreAttributes: false,
  attributeNamePrefix: "",
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: false,
  ignoreDeclaration: true,
  ignorePiTags: true,
  processEntities: true,
  htmlEntities: false,
  maxNestedTags: 400,
});

const NAMED: Record<string, number> = {
  nbsp: 160, ndash: 8211, mdash: 8212, hellip: 8230, lsquo: 8216, rsquo: 8217, ldquo: 8220, rdquo: 8221,
  times: 215, minus: 8722, plusmn: 177, deg: 176, micro: 181, middot: 183, copy: 169, reg: 174, trade: 8482,
  alpha: 945, beta: 946, gamma: 947, delta: 948, mu: 956, sigma: 963, le: 8804, ge: 8805, ne: 8800, thinsp: 8201,
};

export function parseXml(source: string): XNode[] {
  const xml = source
    .replace(/^\uFEFF/, "")
    .replace(/<!DOCTYPE\s[^[>]*(\[[\s\S]*?\]\s*)?>/i, "")
    .replace(/&([a-zA-Z]+);/g, (m, name: string) => (NAMED[name] ? `&#${NAMED[name]};` : ["amp", "lt", "gt", "quot", "apos"].includes(name) ? m : ""))
    .replace(/&#(x[0-9a-fA-F]{1,6}|\d{1,7});/g, (m, ref: string) => {
      const code = ref[0] === "x" ? parseInt(ref.slice(1), 16) : Number(ref);
      return [38, 60, 62, 34, 39].includes(code) || code > 0x10ffff || (code < 32 && ![9, 10, 13].includes(code)) ? m : String.fromCodePoint(code);
    });
  if (/<!ENTITY/i.test(xml)) throw new ImportError("This XML declares its own entities, which aren’t allowed. Export it again without a DOCTYPE subset.");
  const valid = XMLValidator.validate(xml);
  if (valid !== true) throw new ImportError(`The XML isn’t well-formed (line ${valid.err.line}): ${valid.err.msg}`);
  return parser.parse(xml) as XNode[];
}

export const tagOf = (node: XNode) => Object.keys(node).find((k) => k !== ":@") ?? "";
export const isText = (node: XNode) => "#text" in node;
export const kids = (node: XNode): XNode[] => {
  const value = node[tagOf(node)];
  return Array.isArray(value) ? (value as XNode[]) : [];
};
export const attr = (node: XNode | undefined, name: string) => String(((node?.[":@"] ?? {}) as Record<string, unknown>)[name] ?? "");
export const child = (node: XNode | undefined, tag: string) => (node ? kids(node).find((k) => tagOf(k) === tag) : undefined);
export const children = (node: XNode | undefined, tag: string) => (node ? kids(node).filter((k) => tagOf(k) === tag) : []);

export function find(node: XNode | undefined, tag: string): XNode | undefined {
  if (!node) return undefined;
  for (const k of kids(node)) {
    if (tagOf(k) === tag) return k;
    const deep = find(k, tag);
    if (deep) return deep;
  }
  return undefined;
}

export function findAll(node: XNode | undefined, tag: string, out: XNode[] = []): XNode[] {
  if (!node) return out;
  for (const k of kids(node)) {
    if (tagOf(k) === tag) out.push(k);
    findAll(k, tag, out);
  }
  return out;
}

export function rawText(node: XNode | undefined, skip: string[] = []): string {
  if (!node) return "";
  if (isText(node)) return String(node["#text"]);
  if (skip.includes(tagOf(node))) return "";
  return kids(node).map((k) => rawText(k, skip)).join(tagOf(node) === "break" ? " " : "");
}

export const textOf = (node: XNode | undefined, skip: string[] = []) => rawText(node, skip).replace(/\s+/g, " ").trim();

export function serializeMath(node: XNode, display: boolean) {
  const walk = (n: XNode): string => {
    if (isText(n)) return escapeHtml(String(n["#text"]));
    const tag = tagOf(n).replace(/^mml:/, "");
    if (!/^[a-zA-Z][\w-]*$/.test(tag)) return "";
    const attrs = Object.entries((n[":@"] ?? {}) as Record<string, string>)
      .filter(([k]) => !/^xmlns|^(display|id|class|style)$|^on/i.test(k) && /^[\w:-]+$/.test(k))
      .map(([k, v]) => ` ${k.replace(/^mml:/, "")}="${escapeHtml(String(v))}"`)
      .join("");
    return `<${tag}${attrs}>${kids(n).map(walk).join("")}</${tag}>`;
  };
  const inner = kids(node).map(walk).join("");
  return `<math xmlns="http://www.w3.org/1998/Math/MathML" display="${display ? "block" : "inline"}">${inner}</math>`;
}
