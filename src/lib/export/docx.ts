import "server-only";
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  FootnoteReferenceRun,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  type ParagraphChild,
} from "docx";
import { ARTICLE_TYPES, DECLARATION_LABELS, DECLARATION_KINDS } from "@/lib/types";
import type { ExportBundle } from "@/lib/export/load";
import { decodeEntities } from "@/lib/import/html";
import { mathmlToText } from "@/lib/import/omml";
import { formatReference, isNumericStyle } from "@/lib/references/format";
import { authorName, displayEquationNumbers, noteNumbers, pageRange, prepareBody, uniqueAffiliations } from "@/lib/export/shared";
import { isRtl, scriptFor, translationOf } from "@/lib/rtl";
import { galleyLabels, wordBidiLanguage, wordComplexFont } from "@/lib/export/rtl";
import { applyDocxBidi } from "@/lib/export/docxBidi";

type Style = { bold?: boolean; italics?: boolean; underline?: boolean; sup?: boolean; sub?: boolean; link?: string };

function imageSize(data: Buffer): { w: number; h: number; type: "png" | "jpg" | "gif" } | null {
  if (data[0] === 0x89 && data[1] === 0x50) return { w: data.readUInt32BE(16), h: data.readUInt32BE(20), type: "png" };
  if (data[0] === 0x47 && data[1] === 0x49) return { w: data.readUInt16LE(6), h: data.readUInt16LE(8), type: "gif" };
  if (data[0] === 0xff && data[1] === 0xd8) {
    let i = 2;
    while (i < data.length - 9) {
      if (data[i] !== 0xff) return null;
      const marker = data[i + 1];
      const len = data.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { h: data.readUInt16BE(i + 5), w: data.readUInt16BE(i + 7), type: "jpg" };
      i += 2 + len;
    }
  }
  return null;
}

export async function toDocx(b: ExportBundle) {
  const { article, journal } = b;
  const notes = noteNumbers(article);
  const eqNumbers = displayEquationNumbers(article);
  const footnotes: Record<number, { children: Paragraph[] }> = {};
  const L = galleyLabels(article.language);
  const trans = translationOf(article);

  const runs = (html: string, base: Style = {}): ParagraphChild[] => {
    const out: ParagraphChild[] = [];
    const stack: Style[] = [base];
    const re = /<(\/?)(b|strong|i|em|u|sup|sub|a)(?:\s+href="([^"]*)")?[^>]*>|<br\s*\/?>|⟦(m|fn):([^⟧]+)⟧|([^<⟦]+)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(html))) {
      const cur = stack[stack.length - 1];
      if (m[2]) {
        if (m[1]) {
          if (stack.length > 1) stack.pop();
          continue;
        }
        const tag = m[2];
        stack.push({ ...cur, ...(tag === "b" || tag === "strong" ? { bold: true } : tag === "i" || tag === "em" ? { italics: true } : tag === "u" ? { underline: true } : tag === "sup" ? { sup: true } : tag === "sub" ? { sub: true } : { link: decodeEntities(m[3] ?? "") }) });
      } else if (m[0].startsWith("<br")) {
        out.push(new TextRun({ break: 1 }));
      } else if (m[4] === "fn") {
        const n = notes.order.indexOf(m[5]) + 1;
        if (n) {
          footnotes[n] ??= { children: [new Paragraph({ children: runs(notes.notes[n - 1].html) })] };
          out.push(new FootnoteReferenceRun(n));
        }
      } else if (m[4] === "m") {
        const eq = article.equations.find((e) => e.id === m![5]);
        if (eq) out.push(new TextRun({ text: mathmlToText(eq.mathml), italics: true, font: "Cambria Math" }));
      } else if (m[6]) {
        const text = decodeEntities(m[6]);
        const run = new TextRun({ text, bold: cur.bold, italics: cur.italics, underline: cur.underline || cur.link ? {} : undefined, superScript: cur.sup, subScript: cur.sub, color: cur.link ? "0E7490" : undefined });
        out.push(cur.link && /^(https?:|mailto:)/.test(cur.link) ? new ExternalHyperlink({ link: cur.link, children: [run] }) : run);
      }
    }
    return out;
  };

  const children: (Paragraph | Table)[] = [];
  const p = (html: string, opts: ConstructorParameters<typeof Paragraph>[0] & object = {}) => new Paragraph({ ...opts, children: runs(html) });

  children.push(new Paragraph({ children: [new TextRun({ text: journal.name.toUpperCase(), bold: true, size: 18, color: journal.accent.replace("#", "") })], spacing: { after: 60 } }));
  const issueLine = [article.volume && `Vol. ${article.volume}`, article.issue && `No. ${article.issue}`, pageRange(article) && `pp. ${pageRange(article)}`, article.doi && `https://doi.org/${article.doi}`].filter(Boolean).join(" · ");
  if (issueLine) children.push(new Paragraph({ children: [new TextRun({ text: issueLine, size: 18, color: "64748B" })], spacing: { after: 240 } }));
  children.push(new Paragraph({ children: [new TextRun({ text: ARTICLE_TYPES[article.articleType] ?? "Article", italics: true, size: 20, color: "475569" })] }));
  children.push(new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: article.title || "Untitled article" })] }));
  if (article.subtitle) children.push(new Paragraph({ children: [new TextRun({ text: article.subtitle, size: 28, color: "475569" })] }));
  const affs = uniqueAffiliations(article);
  if (article.authors.length) {
    children.push(
      new Paragraph({
        spacing: { before: 120, after: 60 },
        children: article.authors.flatMap((a, i) => {
          const n = affs.indexOf(a.affiliation) + 1;
          return [new TextRun({ text: (i ? ", " : "") + authorName(a), bold: true }), ...(n ? [new TextRun({ text: String(n), superScript: true })] : []), ...(a.corresponding ? [new TextRun({ text: "*", superScript: true })] : [])];
        }),
      }),
    );
    affs.forEach((a, i) => children.push(new Paragraph({ children: [new TextRun({ text: String(i + 1), superScript: true, size: 18 }), new TextRun({ text: ` ${a}`, size: 18, color: "475569" })] })));
    const corr = article.authors.find((a) => a.corresponding && a.email);
    if (corr) children.push(new Paragraph({ children: [new TextRun({ text: `* Corresponding author: ${corr.email}`, size: 18, color: "475569" })] }));
  }
  if (article.abstract) {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(L.abstract)] }));
    article.abstract.split(/\n{2,}/).forEach((t) => children.push(new Paragraph({ children: [new TextRun(t)], alignment: AlignmentType.JUSTIFIED })));
    if (article.keywords.length) children.push(new Paragraph({ children: [new TextRun({ text: `${L.keywords}: `, bold: true }), new TextRun(article.keywords.join(isRtl(article.language) ? "، " : "; "))], spacing: { before: 120 } }));
  }
  if (trans && (trans.title || trans.abstract.trim())) {
    const TL = galleyLabels(trans.language);
    if (trans.title) children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 240 }, children: [new TextRun(trans.title)] }));
    if (trans.abstract.trim()) children.push(new Paragraph({ children: [new TextRun({ text: TL.abstract, bold: true })], spacing: { before: 120 } }));
    trans.abstract.split(/\n{2,}/).filter((t) => t.trim()).forEach((t) => children.push(new Paragraph({ children: [new TextRun(t)], alignment: AlignmentType.JUSTIFIED })));
    if (trans.keywords.length) children.push(new Paragraph({ children: [new TextRun({ text: `${TL.keywords}: `, bold: true }), new TextRun(trans.keywords.join(isRtl(trans.language) ? "، " : "; "))], spacing: { before: 120 } }));
  }

  const { items } = prepareBody(article.body);
  for (const item of items) {
    if (item.role === "heading") {
      const level = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3][Math.min(Math.max(item.level || 1, 1), 3) - 1];
      children.push(p(item.html, { heading: level }));
    } else if (item.role === "paragraph" || item.role === "caption") {
      children.push(p(item.html, { alignment: AlignmentType.JUSTIFIED, spacing: { after: 120 } }));
    } else if (item.role === "list") {
      const ordered = /^\s*<ol/.test(item.html);
      for (const li of item.html.matchAll(/<li>([\s\S]*?)<\/li>/g)) children.push(p(li[1], ordered ? { numbering: { reference: "ordered", level: 0 } } : { bullet: { level: 0 } }));
    } else if (item.role === "equation") {
      const id = item.html.match(/⟦m:([^⟧]+)⟧/)?.[1] ?? "";
      const eq = article.equations.find((e) => e.id === id);
      if (eq) children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 120 }, children: [new TextRun({ text: mathmlToText(eq.mathml), italics: true, font: "Cambria Math" }), new TextRun({ text: `\t(${eqNumbers.get(id)})` })] }));
    } else if (item.role === "table") {
      if (item.label) children.push(new Paragraph({ children: [new TextRun({ text: `${item.label}. `, bold: true }), ...runs(item.caption ?? "")], spacing: { before: 200, after: 80 } }));
      const rows = [...item.html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<(t[dh])[^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => ({ head: c[1] === "th", html: c[2] })));
      const width = Math.max(1, ...rows.map((r) => r.length));
      if (rows.length)
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: rows.map(
              (r) =>
                new TableRow({
                  tableHeader: r.every((c) => c.head),
                  children: Array.from({ length: width }, (_, i) =>
                    new TableCell({ children: [new Paragraph({ children: runs(r[i]?.html ?? "", r[i]?.head ? { bold: true } : {}) })], borders: { top: { style: BorderStyle.SINGLE, size: 2, color: "CBD5E1" }, bottom: { style: BorderStyle.SINGLE, size: 2, color: "CBD5E1" }, left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" } } }),
                  ),
                }),
            ),
          }),
        );
    } else if (item.role === "image") {
      const asset = item.assetId ? b.assets.get(item.assetId) : undefined;
      const size = asset ? imageSize(asset.data) : null;
      if (asset && size) {
        const scale = Math.min(1, 600 / size.w);
        children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 200 }, children: [new ImageRun({ type: size.type, data: asset.data, transformation: { width: Math.round(size.w * scale), height: Math.round(size.h * scale) }, altText: { name: item.label ?? "Figure", description: (item.caption ?? "").replace(/<[^>]+>/g, ""), title: item.label ?? "Figure" } })] }));
      } else {
        children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `[${item.label ?? "Figure"}: image in a format Word can’t embed]`, italics: true, color: "94A3B8" })] }));
      }
      children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: `${item.label ?? "Figure"}. `, bold: true }), ...runs(item.caption ?? "")] }));
    }
  }

  const declared = DECLARATION_KINDS.filter((k) => article.declarations[k]?.trim());
  if (declared.length) {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(L.declarations)] }));
    for (const k of declared) children.push(new Paragraph({ children: [new TextRun({ text: `${DECLARATION_LABELS[k]}. `, bold: true }), new TextRun(article.declarations[k])], spacing: { after: 120 } }));
  }
  if (b.supplements.length) {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(L.supplements)] }));
    for (const s of b.supplements) children.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: `${s.label || s.name}: `, bold: true }), new TextRun(s.caption || s.name)] }));
  }
  if (article.references.length) {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(L.references)] }));
    article.references.forEach((r, i) => {
      const html = formatReference(r, journal.citationStyle);
      const prefix = isNumericStyle(journal.citationStyle) ? `[${i + 1}] ` : "";
      children.push(new Paragraph({ indent: { left: 360, hanging: 360 }, spacing: { after: 100 }, children: [new TextRun(prefix), ...runs(html.replace(/<a [^>]*>([\s\S]*?)<\/a>/g, "$1"))] }));
    });
  }

  const doc = new Document({
    creator: "Aquarius",
    title: article.title,
    description: article.abstract.slice(0, 250),
    styles: { default: { document: { run: { font: { ascii: "Georgia", hAnsi: "Georgia", cs: wordComplexFont(article.language, trans?.language) }, size: 22, sizeComplexScript: scriptFor(article.language) === "nastaliq" ? 26 : 24, language: { value: "en-US", bidirectional: wordBidiLanguage(article.language, trans?.language) } } } } },
    numbering: { config: [{ reference: "ordered", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.START, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] }] },
    footnotes,
    sections: [{ properties: { page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } }, children }],
  });
  return applyDocxBidi(await Packer.toBuffer(doc), isRtl(article.language));
}
