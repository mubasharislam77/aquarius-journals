import type { Block, BlockRole, DeclarationKind } from "@/lib/types";

const DECLARATION_PATTERNS: [DeclarationKind, RegExp][] = [
  ["acknowledgements", /^acknowledg(e)?ments?\b/i],
  ["funding", /^(funding|financial support|funding (information|statement|sources?)|grant information)\b/i],
  ["conflicts", /^(conflicts? of interests?|competing interests?|declaration of (competing )?interests?|disclosure statement)\b/i],
  ["dataAvailability", /^(data availability|availability of data|data access|data sharing)\b/i],
  ["ethics", /^(ethics|ethical (approval|statement|considerations)|institutional review board)\b/i],
  ["consent", /^(informed consent|consent (to|for) (participate|publication))\b/i],
  ["contributions", /^(author(s|s’|s')? contributions?|credit (author )?statement|contributor ?ship)\b/i],
  ["aiDisclosure", /^(declaration of generative ai|use of (generative )?ai|generative ai|ai (disclosure|statement))\b/i],
];
const DECLARATIONS_UMBRELLA = /^(declarations?|statements and declarations|compliance with ethical standards|author statements?)\s*:?$/i;

export function declarationKind(text: string): DeclarationKind | null {
  const clean = text.replace(/^\d+(\.\d+)*\.?\s*/, "").trim();
  return DECLARATION_PATTERNS.find(([, re]) => re.test(clean))?.[0] ?? null;
}

const INLINE_LABEL = /^(.{3,60}?)\s*[:.\-—–]\s+(.{10,})$/;

const REF_HEADING = /^(\d+[.)]?\s*)?(references?|bibliography|works cited|literature cited|reference list|sources|حوالہ جات|حوالے|کتابیات|المراجع|المصادر|منابع)\s*[:：]?$/i;
const ABSTRACT = /^(abstract|خلاصہ|ملخص|الملخص|چکیده)\s*[:：.\-—–]?\s*/i;
const KEYWORDS = /^(key\s?words?|index terms|کلیدی الفاظ|الكلمات المفتاحية|کلیدواژه‌ها|کلیدواژه ها|واژگان کلیدی)\s*[:：.\-—–]\s*/i;
const CAPTION = /^(figure|fig\.|table|chart|plate)\s*\d+[a-z]?\s*[:.\-—–]/i;
const AFFILIATION = /(universit|department|dept\.|institute|college|school of|faculty|hospital|centre|center|laborator|@|lahore|pakistan)/i;
const NUMBERED_HEADING = /^(\d+(\.\d+){0,2})\.?\s+[A-Z][^.]{0,90}$/;
const COMMON_SECTIONS = /^(introduction|background|literature review|methods?|methodology|materials and methods|results|discussion|conclusions?|limitations|recommendations|results and discussion|theoretical framework)\b/i;

function isBoldOnly(block: Block) {
  return /^<b>[\s\S]*<\/b>$/.test(block.html.trim()) && block.text.length < 120;
}

function asHeading(block: Block): number {
  if (block.role === "heading") return block.level || 1;
  if (block.role !== "paragraph" || block.text.length > 120 || /[.:;,]$/.test(block.text)) return 0;
  const numbered = block.text.match(NUMBERED_HEADING);
  if (numbered) return Math.min(numbered[1].split(".").length, 3);
  if (COMMON_SECTIONS.test(block.text) && block.text.split(" ").length <= 6) return 1;
  if (isBoldOnly(block)) return 2;
  return 0;
}

export function detectRoles(input: Block[]): Block[] {
  const blocks = input.map((b) => ({ ...b }));
  const set = (b: Block, role: BlockRole, level = b.level) => Object.assign(b, { role, level });

  let titleIndex = blocks.findIndex((b) => b.role === "title");
  if (titleIndex < 0) {
    titleIndex = blocks.findIndex((b) => (b.role === "heading" || b.role === "paragraph") && b.text.length > 3 && b.text.length < 300);
    if (titleIndex >= 0) set(blocks[titleIndex], "title", 0);
  }

  const firstStructural = blocks.findIndex(
    (b, i) => i > titleIndex && (ABSTRACT.test(b.text) || KEYWORDS.test(b.text) || asHeading(b) > 0),
  );
  const frontEnd = firstStructural < 0 ? Math.min(blocks.length, titleIndex + 4) : firstStructural;
  for (let i = titleIndex + 1; i < frontEnd; i++) {
    const b = blocks[i];
    if (b.role !== "paragraph" || b.text.length > 400) continue;
    set(b, AFFILIATION.test(b.text) ? "affiliation" : "author", 0);
  }

  let mode: "body" | "abstract" | "references" | "declaration" = "body";
  let declKind: DeclarationKind | null = null;
  for (let i = Math.max(titleIndex + 1, 0); i < blocks.length; i++) {
    const b = blocks[i];
    if (b.role === "title" || b.role === "author" || b.role === "affiliation" || b.role === "ignore") continue;
    if (b.role === "image" || b.role === "table" || b.role === "equation") {
      mode = mode === "abstract" ? "body" : mode;
      continue;
    }

    if (ABSTRACT.test(b.text)) {
      const rest = b.text.replace(ABSTRACT, "");
      if (rest.length > 40) set(b, "abstract", 0);
      else set(b, "ignore", 0);
      mode = "abstract";
      continue;
    }
    if (KEYWORDS.test(b.text)) {
      set(b, "keywords", 0);
      mode = "body";
      continue;
    }

    const headingLevel = asHeading(b);
    const shortLine = b.role === "paragraph" && b.text.length < 60 && !/[.;,]$/.test(b.text);
    const kindFromHeading = headingLevel || shortLine ? declarationKind(b.text) : null;
    const umbrella = (headingLevel || shortLine) && DECLARATIONS_UMBRELLA.test(b.text.replace(/^\d+(\.\d+)*\.?\s*/, ""));
    if (kindFromHeading || umbrella) {
      set(b, "ignore", 0);
      mode = "declaration";
      declKind = kindFromHeading;
      continue;
    }
    if (mode !== "references" && b.role === "paragraph") {
      const label = b.text.match(INLINE_LABEL);
      const inlineKind = label ? declarationKind(label[1]) : null;
      if (inlineKind) {
        set(b, "declaration", 0);
        b.kind = inlineKind;
        continue;
      }
    }
    if (headingLevel && REF_HEADING.test(b.text)) {
      set(b, "ignore", 0);
      mode = "references";
      continue;
    }
    if (headingLevel) {
      set(b, "heading", headingLevel);
      mode = "body";
      continue;
    }

    if (CAPTION.test(b.text) && b.text.length < 600) {
      set(b, "caption", 0);
      continue;
    }

    if (mode === "declaration") {
      if (declKind && b.role !== "list") {
        set(b, "declaration", 0);
        b.kind = declKind;
      } else if (b.role !== "list") {
        set(b, "paragraph", 0);
      }
      continue;
    }
    if (mode === "references") {
      if (b.role === "list") set(b, "reference", 0);
      else if (b.text.length > 15) set(b, "reference", 0);
      continue;
    }
    if (mode === "abstract") {
      set(b, "abstract", 0);
      continue;
    }
    if (b.role !== "list") set(b, "paragraph", 0);
  }
  return blocks;
}
