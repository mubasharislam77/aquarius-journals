import "server-only";
import mammoth from "mammoth";
import JSZip from "jszip";
import { marked, type Token, type Tokens } from "marked";
import type { Block, Equation, Footnote } from "@/lib/types";
import { htmlToBlocks, makeBlock } from "@/lib/import/blocks";
import { sanitizeBlock, sanitizeInline, textToInline } from "@/lib/import/html";
import { ommlToMathml } from "@/lib/import/omml";
import { fnToken, mathToken, shortId } from "@/lib/tokens";

export type ExtractedImage = { index: number; contentType: string; data: Buffer };
export type ReadResult = { blocks: Block[]; images: ExtractedImage[]; warnings: string[]; equations: Equation[]; footnotes: Footnote[] };

const STYLE_MAP = [
  "p[style-name='Title'] => h1.doc-title:fresh",
  "p[style-name='Subtitle'] => h2:fresh",
  "p[style-name='Heading 1'] => h1:fresh",
  "p[style-name='Heading 2'] => h2:fresh",
  "p[style-name='Heading 3'] => h3:fresh",
];

async function extractEquations(buffer: Buffer) {
  const zip = await JSZip.loadAsync(buffer);
  const file = zip.file("word/document.xml");
  if (!file) return { buffer, equations: [] as Equation[], failed: 0 };
  let xml = await file.async("string");
  const equations: Equation[] = [];
  let failed = 0;
  const swap = (fragment: string, display: boolean) => {
    try {
      const id = shortId("eq");
      const { mathml } = ommlToMathml(fragment, display);
      equations.push({ id, mathml, latex: "", display });
      return `<w:r><w:t xml:space="preserve">${mathToken(id)}</w:t></w:r>`;
    } catch {
      failed++;
      return "";
    }
  };
  xml = xml.replace(/<m:oMathPara\b[^>]*>[\s\S]*?<\/m:oMathPara>/g, (f) => swap(f, true));
  xml = xml.replace(/<m:oMath\b[^>]*>[\s\S]*?<\/m:oMath>/g, (f) => swap(f, false));
  if (!equations.length && !failed) return { buffer, equations, failed };
  zip.file("word/document.xml", xml);
  return { buffer: await zip.generateAsync({ type: "nodebuffer" }), equations, failed };
}

function extractNotes(html: string) {
  const footnotes: Footnote[] = [];
  const ids = new Map<string, string>();
  let out = html.replace(/<ol>((?:\s*<li id="(?:footnote|endnote)-[^"]+">[\s\S]*?<\/li>)+)\s*<\/ol>/g, (_, items: string) => {
    for (const m of items.matchAll(/<li id="((?:footnote|endnote)-[^"]+)">([\s\S]*?)<\/li>/g)) {
      const id = shortId("fn");
      ids.set(m[1], id);
      const body = sanitizeInline(m[2].replace(/<a href="#(?:footnote|endnote)-ref-[^"]+">[\s\S]*?<\/a>/g, "")).trim();
      footnotes.push({ id, html: body });
    }
    return "";
  });
  out = out.replace(/<sup><a href="#((?:footnote|endnote)-[^"]+)" id="(?:footnote|endnote)-ref-[^"]+">[\s\S]*?<\/a><\/sup>/g, (whole, ref: string) => {
    const id = ids.get(ref);
    return id ? fnToken(id) : "";
  });
  return { html: out, footnotes };
}

export async function readDocx(input: Buffer): Promise<ReadResult> {
  const images: ExtractedImage[] = [];
  const { buffer, equations, failed } = await extractEquations(input);
  const result = await mammoth.convertToHtml(
    { buffer },
    {
      styleMap: STYLE_MAP,
      convertImage: mammoth.images.imgElement(async (image) => {
        const index = images.length;
        images.push({ index, contentType: image.contentType, data: await image.readAsBuffer() });
        return { src: `asset:${index}` };
      }),
    },
  );
  const { html, footnotes } = extractNotes(result.value);
  const warnings = result.messages
    .filter((m) => m.type === "warning" && !/unrecognised (paragraph|run) style|An unrecognised element/i.test(m.message))
    .map((m) => m.message)
    .slice(0, 20);
  if (failed) warnings.push(`${failed} equation(s) could not be converted. Re-type them in the Manuscript step.`);
  if (/w:object|v:shape/.test(result.value)) warnings.push("Legacy embedded objects (old Equation Editor or OLE drawings) cannot be converted and were skipped.");
  const displayIds = new Set(equations.filter((e) => e.display).map((e) => e.id));
  return { blocks: htmlToBlocks(html, displayIds), images, warnings, equations, footnotes };
}

function inline(tokens: Token[] | undefined, raw: string) {
  return sanitizeInline(tokens ? marked.parser([{ type: "paragraph", tokens, raw, text: raw } as Tokens.Paragraph]) : textToInline(raw));
}

export function readMarkdown(source: string): ReadResult {
  const blocks: Block[] = [];
  for (const token of marked.lexer(source)) {
    if (token.type === "heading") {
      const t = token as Tokens.Heading;
      blocks.push(makeBlock("heading", inline(t.tokens, t.text), Math.min(t.depth, 3)));
    } else if (token.type === "paragraph") {
      const t = token as Tokens.Paragraph;
      blocks.push(makeBlock("paragraph", inline(t.tokens, t.text)));
    } else if (token.type === "list" || token.type === "table") {
      blocks.push(makeBlock(token.type, sanitizeBlock(marked.parser([token]))));
    } else if (token.type === "blockquote" || token.type === "code") {
      blocks.push(makeBlock("paragraph", textToInline((token as Tokens.Code).text)));
    }
  }
  return { blocks, images: [], warnings: [], equations: [], footnotes: [] };
}

export function readPlainText(source: string): ReadResult {
  const blocks = source
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .flatMap((chunk) => {
      const lines = chunk.split("\n").map((l) => l.trim());
      const looksLikeList = lines.length > 1 && lines.every((l) => /^(\[\d+\]|\d+[.)]|[-•*])\s+/.test(l));
      return looksLikeList ? lines.map((l) => makeBlock("paragraph", textToInline(l))) : [makeBlock("paragraph", textToInline(lines.join(" ")))];
    });
  return { blocks, images: [], warnings: [], equations: [], footnotes: [] };
}

export function looksLikeMarkdown(source: string) {
  return /^#{1,6}\s|\*\*[^*]+\*\*|^\s*[-*]\s|\|.+\|/m.test(source);
}

