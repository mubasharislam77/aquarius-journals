import "server-only";
import JSZip from "jszip";

const ARABIC = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u;
const STRONG = /\p{L}/u;

const AFTER_BIDI = ["adjustRightInd", "snapToGrid", "spacing", "ind", "contextualSpacing", "mirrorIndents", "suppressOverlap", "jc", "textDirection", "textAlignment", "textboxTightWrap", "outlineLvl", "divId", "cnfStyle", "rPr", "sectPr", "pPrChange"];
const AFTER_RTL = ["cs", "em", "lang", "eastAsianLayout", "specVanish", "oMath"];
const AFTER_BIDI_VISUAL = ["tblStyleRowBandSize", "tblStyleColBandSize", "tblW", "jc", "tblCellSpacing", "tblInd", "tblBorders", "shd", "tblLayout", "tblCellMar", "tblLook", "tblCaption", "tblDescription", "tblPrChange"];

export function startsRtl(text: string, fallback: boolean) {
  const first = text.match(STRONG)?.[0];
  return first ? ARABIC.test(first) : fallback;
}

function insertOrdered(props: string, tag: string, before: string[]) {
  const re = new RegExp(`<w:(${before.join("|")})[\\s/>]`);
  const at = props.search(re);
  return at < 0 ? props + tag : props.slice(0, at) + tag + props.slice(at);
}

function markRuns(xml: string) {
  return xml.replace(/<w:r(\s[^>]*)?>([\s\S]*?)<\/w:r>/g, (whole, attrs: string | undefined, inner: string) => {
    const text = [...inner.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");
    if (!ARABIC.test(text) || /<w:rtl\/>/.test(inner)) return whole;
    const next = /<w:rPr>/.test(inner) ? inner.replace(/<w:rPr>([\s\S]*?)<\/w:rPr>/, (_, props: string) => `<w:rPr>${insertOrdered(props, "<w:rtl/>", AFTER_RTL)}</w:rPr>`) : `<w:rPr><w:rtl/></w:rPr>${inner}`;
    return `<w:r${attrs ?? ""}>${next}</w:r>`;
  });
}

function markParagraphs(xml: string, rtlDefault: boolean) {
  return xml.replace(/<w:p(\s[^>]*[^/])?>([\s\S]*?)<\/w:p>/g, (whole, attrs: string | undefined, inner: string) => {
    if (/<w:bidi\b/.test(inner)) return whole;
    const text = [...inner.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");
    if (!startsRtl(text, rtlDefault)) return whole;
    const next = /^<w:pPr>/.test(inner) ? inner.replace(/^<w:pPr>([\s\S]*?)<\/w:pPr>/, (_, props: string) => `<w:pPr>${insertOrdered(props, "<w:bidi/>", AFTER_BIDI)}</w:pPr>`) : `<w:pPr><w:bidi/></w:pPr>${inner}`;
    return `<w:p${attrs ?? ""}>${next}</w:p>`;
  });
}

function mirrorTables(xml: string) {
  return xml.replace(/<w:tblPr>([\s\S]*?)<\/w:tblPr>/g, (whole, props: string) => (/<w:bidiVisual/.test(props) ? whole : `<w:tblPr>${insertOrdered(props, "<w:bidiVisual/>", AFTER_BIDI_VISUAL)}</w:tblPr>`));
}

export async function applyDocxBidi(buffer: Buffer, rtlDefault: boolean) {
  const zip = await JSZip.loadAsync(buffer);
  let changed = false;
  for (const name of ["word/document.xml", "word/footnotes.xml"]) {
    const file = zip.file(name);
    if (!file) continue;
    const xml = await file.async("string");
    if (!rtlDefault && !ARABIC.test(xml)) continue;
    const marked = markParagraphs(markRuns(xml), rtlDefault);
    zip.file(name, rtlDefault ? mirrorTables(marked) : marked);
    changed = true;
  }
  return changed ? zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }) : buffer;
}
