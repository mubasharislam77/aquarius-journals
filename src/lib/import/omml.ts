import { XMLParser } from "fast-xml-parser";

type Node = Record<string, unknown>;

const parser = new XMLParser({
  preserveOrder: true,
  ignoreAttributes: false,
  attributeNamePrefix: "",
  parseTagValue: false,
  trimValues: false,
});

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function tagOf(node: Node) {
  return Object.keys(node).find((k) => k !== ":@") ?? "";
}

function kids(node: Node): Node[] {
  const tag = tagOf(node);
  const value = node[tag];
  return Array.isArray(value) ? (value as Node[]) : [];
}

function child(node: Node, tag: string): Node | undefined {
  return kids(node).find((k) => tagOf(k) === tag);
}

function children(node: Node, tag: string): Node[] {
  return kids(node).filter((k) => tagOf(k) === tag);
}

function prop(node: Node, prTag: string, name: string): string | undefined {
  const pr = child(node, prTag);
  if (!pr) return undefined;
  const p = child(pr, name);
  if (!p) return undefined;
  const attrs = (p[":@"] ?? {}) as Record<string, string>;
  return attrs["m:val"] ?? attrs["w:val"] ?? "";
}

function textOf(node: Node): string {
  if ("#text" in node) return String(node["#text"]);
  return kids(node).map(textOf).join("");
}

const OPERATORS = /[+\-−=<>≤≥≠±×÷·∗∘∙∝∞∈∉⊂⊃⊆⊇∪∩∧∨¬→←↔⇒⇔∀∃∂∇∑∏∫,;:!|/()[\]{}⟨⟩'′″≈≡∼≅^~]/;

function runToMathml(run: Node): string {
  const text = children(run, "m:t").map(textOf).join("");
  if (!text) return "";
  const sty = prop(run, "m:rPr", "m:sty");
  const normalText = child(child(run, "m:rPr") ?? {}, "m:nor") !== undefined;
  if (normalText) return `<mtext>${esc(text)}</mtext>`;
  if (sty === "p" && /^[A-Za-z]{2,}$/.test(text.trim())) return `<mi mathvariant="normal">${esc(text.trim())}</mi>`;
  const out: string[] = [];
  const re = /(\d+(?:[.,]\d+)*)|([A-Za-zͰ-Ͽ℀-⅏])|(\s+)|(.)/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m[1]) out.push(`<mn>${esc(m[1])}</mn>`);
    else if (m[2]) out.push(sty === "p" ? `<mi mathvariant="normal">${esc(m[2])}</mi>` : sty === "b" ? `<mi mathvariant="bold">${esc(m[2])}</mi>` : `<mi>${esc(m[2])}</mi>`);
    else if (m[3]) continue;
    else if (m[4]) out.push(OPERATORS.test(m[4]) ? `<mo>${esc(m[4])}</mo>` : `<mi>${esc(m[4])}</mi>`);
  }
  return out.join("");
}

const row = (inner: string) => `<mrow>${inner}</mrow>`;
const part = (node: Node, tag: string) => {
  const c = child(node, tag);
  return row(c ? convert(kids(c)) : "");
};
const hasContent = (node: Node, tag: string) => {
  const c = child(node, tag);
  return Boolean(c && textOf(c).trim());
};

function convertNode(node: Node): string {
  const tag = tagOf(node);
  switch (tag) {
    case "m:r":
      return runToMathml(node);
    case "m:f": {
      const type = prop(node, "m:fPr", "m:type");
      if (type === "lin") return row(`${part(node, "m:num")}<mo>/</mo>${part(node, "m:den")}`);
      return `<mfrac${type === "noBar" ? ' linethickness="0"' : ""}>${part(node, "m:num")}${part(node, "m:den")}</mfrac>`;
    }
    case "m:sSup":
      return `<msup>${part(node, "m:e")}${part(node, "m:sup")}</msup>`;
    case "m:sSub":
      return `<msub>${part(node, "m:e")}${part(node, "m:sub")}</msub>`;
    case "m:sSubSup":
      return `<msubsup>${part(node, "m:e")}${part(node, "m:sub")}${part(node, "m:sup")}</msubsup>`;
    case "m:sPre":
      return `<mmultiscripts>${part(node, "m:e")}<mprescripts/>${part(node, "m:sub")}${part(node, "m:sup")}</mmultiscripts>`;
    case "m:rad": {
      const hide = prop(node, "m:radPr", "m:degHide");
      if (hide === "1" || hide === "on" || hide === "" || !hasContent(node, "m:deg")) return `<msqrt>${part(node, "m:e")}</msqrt>`;
      return `<mroot>${part(node, "m:e")}${part(node, "m:deg")}</mroot>`;
    }
    case "m:d": {
      const beg = prop(node, "m:dPr", "m:begChr") ?? "(";
      const end = prop(node, "m:dPr", "m:endChr") ?? ")";
      const sep = prop(node, "m:dPr", "m:sepChr") ?? "|";
      const items = children(node, "m:e").map((e) => row(convert(kids(e))));
      return row(`${beg ? `<mo fence="true">${esc(beg)}</mo>` : ""}${items.join(`<mo separator="true">${esc(sep)}</mo>`)}${end ? `<mo fence="true">${esc(end)}</mo>` : ""}`);
    }
    case "m:nary": {
      const chr = prop(node, "m:naryPr", "m:chr") ?? "∫";
      const under = prop(node, "m:naryPr", "m:limLoc") === "undOvr";
      const subHide = ["1", "on", ""].includes(prop(node, "m:naryPr", "m:subHide") ?? "0") || !hasContent(node, "m:sub");
      const supHide = ["1", "on", ""].includes(prop(node, "m:naryPr", "m:supHide") ?? "0") || !hasContent(node, "m:sup");
      const op = `<mo largeop="true">${esc(chr)}</mo>`;
      let head = op;
      if (!subHide && !supHide) head = under ? `<munderover>${op}${part(node, "m:sub")}${part(node, "m:sup")}</munderover>` : `<msubsup>${op}${part(node, "m:sub")}${part(node, "m:sup")}</msubsup>`;
      else if (!subHide) head = under ? `<munder>${op}${part(node, "m:sub")}</munder>` : `<msub>${op}${part(node, "m:sub")}</msub>`;
      else if (!supHide) head = under ? `<mover>${op}${part(node, "m:sup")}</mover>` : `<msup>${op}${part(node, "m:sup")}</msup>`;
      return row(`${head}${part(node, "m:e")}`);
    }
    case "m:func":
      return row(`${part(node, "m:fName")}<mo>&#x2061;</mo>${part(node, "m:e")}`);
    case "m:acc": {
      const chr = prop(node, "m:accPr", "m:chr") ?? "̂";
      return `<mover accent="true">${part(node, "m:e")}<mo>${esc(chr)}</mo></mover>`;
    }
    case "m:bar":
      return prop(node, "m:barPr", "m:pos") === "top" ? `<mover accent="true">${part(node, "m:e")}<mo>&#x203E;</mo></mover>` : `<munder accentunder="true">${part(node, "m:e")}<mo>&#x5F;</mo></munder>`;
    case "m:groupChr": {
      const chr = prop(node, "m:groupChrPr", "m:chr") ?? "⏟";
      const top = prop(node, "m:groupChrPr", "m:pos") === "top";
      return top ? `<mover>${part(node, "m:e")}<mo>${esc(chr)}</mo></mover>` : `<munder>${part(node, "m:e")}<mo>${esc(chr)}</mo></munder>`;
    }
    case "m:limLow":
      return `<munder>${part(node, "m:e")}${part(node, "m:lim")}</munder>`;
    case "m:limUpp":
      return `<mover>${part(node, "m:e")}${part(node, "m:lim")}</mover>`;
    case "m:m":
      return `<mtable>${children(node, "m:mr").map((mr) => `<mtr>${children(mr, "m:e").map((e) => `<mtd>${row(convert(kids(e)))}</mtd>`).join("")}</mtr>`).join("")}</mtable>`;
    case "m:eqArr":
      return `<mtable columnalign="left">${children(node, "m:e").map((e) => `<mtr><mtd>${row(convert(kids(e)))}</mtd></mtr>`).join("")}</mtable>`;
    case "#text":
      return "";
    default:
      if (/Pr$/.test(tag) || tag === "w:rPr" || tag === "m:ctrlPr") return "";
      return convert(kids(node));
  }
}

function convert(nodes: Node[]): string {
  return nodes.map(convertNode).join("");
}

export function ommlToMathml(fragment: string, display: boolean): { mathml: string; text: string } {
  const tree = parser.parse(fragment) as Node[];
  const inner = convert(tree);
  const text = tree.map(textOf).join("").replace(/\s+/g, " ").trim();
  return { mathml: `<math xmlns="http://www.w3.org/1998/Math/MathML" display="${display ? "block" : "inline"}">${row(inner)}</math>`, text };
}

export function mathmlToText(mathml: string) {
  return mathml.replace(/<[^>]+>/g, " ").replace(/&#x2061;/g, "").replace(/\s+/g, " ").trim();
}
