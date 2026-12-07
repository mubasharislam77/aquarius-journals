import type { Reference } from "@/lib/types";

let seq = 0;
export function referenceId() {
  seq = (seq + 1) % 100000;
  return `r${Date.now().toString(36)}${seq.toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}

export function emptyReference(raw = ""): Reference {
  return { id: referenceId(), raw, authors: [], year: "", title: "", source: "", volume: "", issue: "", pages: "", doi: "", url: "" };
}

const DOI_RE = /\b(10\.\d{4,9}\/[^\s"<>]+[^\s"<>.,;)\]])/i;

export function extractDoi(text: string) {
  const match = text.replace(/https?:\/\/(dx\.)?doi\.org\//i, "").match(DOI_RE);
  return match ? match[1] : "";
}

export function isValidDoi(doi: string) {
  return /^10\.\d{4,9}\/\S+$/.test(doi.trim());
}

const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\u0870-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
export const hasArabicScript = (text: string) => ARABIC_SCRIPT.test(text);

function splitArabicAuthors(segment: string): string[] {
  const cleaned = segment.replace(/\s*(?:&|؛|;)\s*|\s+(?:and|اور|و)\s+/gi, "|").replace(/[.,،؛\s]+$/, "");
  const authors: string[] = [];
  for (const group of cleaned.split("|")) {
    const parts = group.split(/\s*[,،]\s*/).map((p) => p.trim()).filter(Boolean);
    for (let i = 0; i < parts.length; i += 2) authors.push(parts[i + 1] ? `${parts[i]}، ${parts[i + 1]}` : parts[i]);
  }
  return authors.slice(0, 30);
}

function splitAuthors(segment: string): string[] {
  if (hasArabicScript(segment)) return splitArabicAuthors(segment);
  const cleaned = segment.replace(/\bet al\.?/i, "").replace(/\s*&\s*|\s+and\s+/gi, ", ").replace(/[.,\s]+$/, "");
  const parts = cleaned.split(/,\s*/).map((p) => p.trim()).filter(Boolean);
  const authors: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const current = parts[i];
    const next = parts[i + 1];
    if (next && /^([A-Z]\.?-?){1,4}$/.test(next.replace(/\s/g, ""))) {
      authors.push(`${current}, ${/\.$/.test(next) ? next : `${next}.`}`);
      i++;
    } else {
      authors.push(current);
    }
  }
  return authors.slice(0, 30);
}

export function parseReference(input: string): Reference {
  const raw = input.replace(/\s+/g, " ").trim();
  const ref = emptyReference(raw);
  let text = raw.replace(/^\s*(\[\d+\]|\d+[.)])\s*/, "");
  ref.doi = extractDoi(text);
  const url = text.match(/https?:\/\/[^\s]+/);
  if (url && !/doi\.org/i.test(url[0])) ref.url = url[0].replace(/[.,;]$/, "");
  text = text.replace(/https?:\/\/\S+/g, "").replace(/\bdoi:\s*\S+/gi, "").trim();

  const apa = text.match(/^(.+?)\s*\((\d{4}[a-z]?|n\.d\.)[^)]*\)\.?\s*(.+)$/);
  if (apa) {
    ref.authors = splitAuthors(apa[1]);
    ref.year = apa[2];
    const rest = apa[3];
    const titleEnd = rest.search(/[.?!]\s/);
    ref.title = (titleEnd > 0 ? rest.slice(0, titleEnd + 1) : rest).replace(/\.$/, "").trim();
    fillSource(ref, titleEnd > 0 ? rest.slice(titleEnd + 1) : "");
    return ref;
  }

  const quoted = text.match(/^(.+?)[,.]?\s*["“](.+?)[,.]?["”][,.]?\s*(.*)$/);
  if (quoted) {
    ref.authors = splitAuthors(quoted[1]);
    ref.title = quoted[2].replace(/[,.]$/, "");
    fillSource(ref, quoted[3]);
    const year = quoted[3].match(/\b(19|20)\d{2}\b/);
    if (year) ref.year = year[0];
    return ref;
  }

  const year = text.match(/\b(19|20)\d{2}[a-z]?\b/);
  if (year) ref.year = year[0];
  const sentences = text.split(/\.\s+/);
  if (sentences.length >= 3) {
    ref.authors = splitAuthors(sentences[0]);
    ref.title = sentences[1].trim();
    fillSource(ref, sentences.slice(2).join(". "));
  }
  return ref;
}

function fillSource(ref: Reference, rest: string) {
  const s = rest.replace(/\s*،\s*/g, ", ").replace(/\s*؛\s*/g, "; ").trim();
  if (!s) return;
  const numeric = s.match(/^(.+?)\.\s*((?:19|20)\d{2})[^;:]*;\s*(\d+)\s*(?:\((\w+(?:[-–]\w+)?)\))?\s*(?::\s*(\w*\d+\s*[-–]\s*\w*\d+|e?\d+))?/);
  if (numeric) {
    ref.source = numeric[1].replace(/^in\s+/i, "").trim();
    ref.year ||= numeric[2];
    ref.volume = numeric[3];
    ref.issue = numeric[4] ?? "";
    ref.pages = (numeric[5] ?? "").replace(/\s/g, "").replace("-", "–");
    return;
  }
  const vol = s.match(/^\s*(.+?),\s*(\d+)\s*(?:\((\w+(?:[-–]\w+)?)\))?\s*,?\s*(?:pp?\.\s*)?(\w*\d+\s*[-–]\s*\w*\d+|e?\d+)?/);
  if (vol) {
    ref.source = vol[1].replace(/^in\s+/i, "").replace(/[.,]$/, "").trim();
    ref.volume = vol[2] ?? "";
    ref.issue = vol[3] ?? "";
    ref.pages = (vol[4] ?? "").replace(/\s/g, "").replace("-", "–");
    return;
  }
  ref.source = s.split(/[.;]/)[0].replace(/^in\s+/i, "").trim();
}

export function parseReferenceList(text: string): Reference[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 10)
    .map(parseReference);
}
