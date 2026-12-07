import type { Author, Block, BodyBlock, DeclarationKind, Declarations, Reference } from "@/lib/types";
import { BODY_ROLES, DECLARATION_KINDS } from "@/lib/types";
import { parseReference } from "@/lib/references/parse";
import { htmlToText } from "@/lib/import/html";
import { declarationKind } from "@/lib/import/detect";

let seq = 0;
export function authorId() {
  seq = (seq + 1) % 100000;
  return `a${Date.now().toString(36)}${seq.toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}

export function emptyAuthor(): Author {
  return { id: authorId(), given: "", surname: "", email: "", orcid: "", affiliation: "", corresponding: false, credit: [] };
}

const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const ORCID = /\b(\d{4}-\d{4}-\d{4}-\d{3}[\dX])\b/;

function splitPersonList(text: string) {
  return text
    .replace(EMAIL, "")
    .replace(/\d+|[*†‡§¶]/g, "")
    .split(/\s*(?:,|;|\band\b|&)\s*/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 2 && s.split(" ").length <= 6 && !/@/.test(s));
}

function toAuthor(name: string): Author {
  const parts = name.replace(/\s+/g, " ").trim().split(" ");
  const surname = parts.length > 1 ? parts.pop()! : parts[0];
  return { ...emptyAuthor(), given: parts.length ? parts.join(" ") : "", surname };
}

export function buildAuthors(authorBlocks: Block[], affiliationBlocks: Block[]): Author[] {
  const authors = authorBlocks.flatMap((b) => splitPersonList(b.text)).map(toAuthor);
  const allText = [...authorBlocks, ...affiliationBlocks].map((b) => b.text).join(" ");
  const emails = allText.match(EMAIL) ?? [];
  const orcid = allText.match(ORCID);
  const affiliations = affiliationBlocks.map((b) => b.text.replace(EMAIL, "").replace(/^\d+\s*/, "").replace(/[,;\s]+$/, "").trim()).filter(Boolean);
  authors.forEach((a, i) => {
    a.affiliation = affiliations.length === authors.length ? affiliations[i] : affiliations[0] ?? "";
  });
  if (authors[0]) {
    if (emails[0]) {
      authors[0].email = emails[0];
      authors[0].corresponding = true;
    }
    if (orcid) authors[0].orcid = orcid[1];
  }
  return authors;
}

export function buildReferences(blocks: Block[]): Reference[] {
  return blocks.flatMap((b) => {
    if (/<li>/.test(b.html)) {
      return [...b.html.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => htmlToText(m[1])).filter((t) => t.length > 10);
    }
    return [b.text];
  }).map(parseReference);
}

export function applyBlocks(blocks: Block[]) {
  const by = (role: Block["role"]) => blocks.filter((b) => b.role === role);
  const title = by("title").map((b) => b.text).join(" ").trim();
  const abstract = by("abstract")
    .map((b) => b.text.replace(/^(abstract|خلاصہ|ملخص|الملخص|چکیده)\s*[:：.\-—–]?\s*/i, ""))
    .filter(Boolean)
    .join("\n\n");
  const keywords = by("keywords")
    .flatMap((b) => b.text.replace(/^(key\s?words?|index terms|کلیدی الفاظ|الكلمات المفتاحية|کلیدواژه‌ها|کلیدواژه ها|واژگان کلیدی)\s*[:：.\-—–]\s*/i, "").split(/[;,،؛]/))
    .map((k) => k.trim().replace(/[.۔]$/, ""))
    .filter(Boolean);
  const body = blocks.filter((b): b is BodyBlock => (BODY_ROLES as readonly string[]).includes(b.role));
  const declarations: Partial<Declarations> = {};
  for (const b of by("declaration")) {
    const kind = (DECLARATION_KINDS as readonly string[]).includes(b.kind ?? "") ? (b.kind as DeclarationKind) : null;
    if (!kind) continue;
    const text = b.text.replace(/^(.{3,60}?)\s*[:.\-—–]\s+(?=.{10,})/, (m, label: string) => (declarationKind(label) ? "" : m)).trim();
    declarations[kind] = [declarations[kind], text].filter(Boolean).join("\n\n");
  }
  return {
    declarations,
    title,
    abstract,
    keywords,
    authors: buildAuthors(by("author"), by("affiliation")),
    references: buildReferences(by("reference")),
    body,
  };
}
