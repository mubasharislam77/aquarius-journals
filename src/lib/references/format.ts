import type { CitationStyle, Reference } from "@/lib/types";
import { escapeHtml } from "@/lib/import/html";
import { hasArabicScript } from "@/lib/references/parse";

type Name = { family: string; initials: string; given: string; rtl: boolean };

function parseName(author: string): Name {
  const rtl = hasArabicScript(author);
  const comma = /[,،]/.test(author);
  const words = author.trim().split(/\s+/);
  const [family, given = ""] = comma ? author.split(/\s*[,،]\s*/, 2) : rtl ? [author, ""] : words.length > 1 && /^[A-Z]{1,3}$/.test(words[words.length - 1]) ? [words.slice(0, -1).join(" "), words[words.length - 1]] : [words.pop() ?? author, words.join(" ")];
  const initials = rtl
    ? ""
    : /^[A-Z]{1,3}$/.test(given)
      ? given
      : given
        .split(/[\s.-]+/)
        .filter(Boolean)
        .map((g) => g[0]?.toUpperCase())
        .join("");
  return { family: family.trim(), initials, given: given.trim(), rtl };
}

const short = (n: Name, sep: string, end: string) => (n.rtl ? n.given : n.initials ? `${n.initials.split("").join(sep)}${end}` : "");
const comma = (n: Name) => (n.rtl ? "، " : ", ");
const inverted = (n: Name, sep: string, end: string) => {
  const g = short(n, sep, end);
  return g ? `${n.family}${comma(n)}${g}` : n.family;
};

function joinList(items: string[], last: string) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")}${items.length > 2 ? "," : ""} ${last} ${items[items.length - 1]}`;
}

const chicagoJoin = (items: string[]) => (items.length === 2 ? `${items[0]}, and ${items[1]}` : joinList(items, "and"));

function apaAuthors(names: Name[]) {
  const list = names.map((n) => inverted(n, ". ", "."));
  if (list.length > 20) return `${list.slice(0, 19).join(", ")}, … ${list[list.length - 1]}`;
  return list.length <= 1 ? list.join("") : `${list.slice(0, -1).join(", ")}, & ${list[list.length - 1]}`;
}

function amaAuthors(names: Name[]) {
  const list = names.map((n) => `${n.family} ${short(n, "", "")}`.trim());
  return list.length > 6 ? `${list.slice(0, 3).join(", ")}, et al` : list.join(", ");
}

function ieeeAuthors(names: Name[]) {
  const list = names.map((n) => [short(n, ". ", "."), n.family].filter(Boolean).join(" "));
  return list.length > 6 ? `${list[0]} et al.` : joinList(list, "and");
}

function chicagoAuthors(names: Name[], raw: string[]) {
  if (!names.length) return "";
  const first = /[,،]/.test(raw[0] ?? "") ? raw[0] : inverted(names[0], ". ", ".");
  const rest = raw.slice(1).map((r) => (/[,،]/.test(r) ? r.split(/\s*[,،]\s*/).reverse().join(" ") : r));
  return chicagoJoin([first, ...rest]);
}

function vancouverAuthors(names: Name[]) {
  const list = names.map((n) => `${n.family} ${short(n, "", "")}`.trim());
  return list.length > 6 ? `${list.slice(0, 6).join(", ")}, et al` : list.join(", ");
}

function harvardAuthors(names: Name[]) {
  const list = names.map((n) => inverted(n, ".", "."));
  return list.length > 3 ? `${list[0]} et al.` : joinList(list, "and").replace(/, and /, " and ");
}

function givenOf(raw: string, name: Name) {
  if (!/[,،]/.test(raw)) return raw.trim();
  const given = raw.split(/\s*[,،]\s*/, 2)[1]?.trim() ?? "";
  return `${given} ${name.family}`.trim();
}

function notesAuthors(names: Name[], raw: string[]) {
  if (!names.length) return "";
  const first = /[,،]/.test(raw[0] ?? "") ? raw[0].trim() : inverted(names[0], ". ", ".");
  if (names.length > 10) return `${first}, ${raw.slice(1, 7).map((r, i) => givenOf(r, names[i + 1])).join(", ")}, et al.`;
  return chicagoJoin([first, ...raw.slice(1).map((r, i) => givenOf(r, names[i + 1]))]);
}

const NUMERIC: CitationStyle[] = ["ama", "ieee", "vancouver"];
export const isNumericStyle = (style: CitationStyle) => NUMERIC.includes(style);

const e = escapeHtml;
const doiLink = (doi: string) => (doi ? ` <a href="https://doi.org/${e(doi)}">https://doi.org/${e(doi)}</a>` : "");

export function formatReference(ref: Reference, style: CitationStyle): string {
  if (!ref.title && !ref.authors.length) return e(ref.raw);
  const names = ref.authors.map(parseName);
  const vol = ref.volume ? `${ref.volume}${ref.issue ? `(${ref.issue})` : ""}` : "";
  switch (style) {
    case "ama":
      return `${e(amaAuthors(names))}. ${e(ref.title)}. <i>${e(ref.source)}</i>. ${e(ref.year)}${vol ? `;${e(vol)}` : ""}${ref.pages ? `:${e(ref.pages)}` : ""}.${ref.doi ? ` doi:${e(ref.doi)}` : ""}`;
    case "ieee":
      return `${e(ieeeAuthors(names))}, “${e(ref.title)},” <i>${e(ref.source)}</i>${ref.volume ? `, vol. ${e(ref.volume)}` : ""}${ref.issue ? `, no. ${e(ref.issue)}` : ""}${ref.pages ? `, pp. ${e(ref.pages)}` : ""}${ref.year ? `, ${e(ref.year)}` : ""}${ref.doi ? `, doi: ${e(ref.doi)}` : ""}.`;
    case "chicago":
      return `${e(chicagoAuthors(names, ref.authors))}. ${e(ref.year)}. “${e(ref.title)}.” <i>${e(ref.source)}</i>${ref.volume ? ` ${e(ref.volume)}` : ""}${ref.issue ? ` (${e(ref.issue)})` : ""}${ref.pages ? `: ${e(ref.pages)}` : ""}.${doiLink(ref.doi)}`;
    case "vancouver":
      return `${e(vancouverAuthors(names))}. ${e(ref.title)}. ${e(ref.source)}. ${e(ref.year)}${vol ? `;${e(vol)}` : ""}${ref.pages ? `:${e(ref.pages)}` : ""}.${ref.doi ? ` doi:${e(ref.doi)}` : ""}`;
    case "harvard":
      return `${e(harvardAuthors(names))} (${e(ref.year || "n.d.")}) ‘${e(ref.title)}’, <i>${e(ref.source)}</i>${vol ? `, ${e(vol)}` : ""}${ref.pages ? `, pp. ${e(ref.pages)}` : ""}.${ref.doi ? ` Available at:${doiLink(ref.doi)}.` : ""}`;
    case "chicago-notes":
      return `${e(notesAuthors(names, ref.authors))}. “${e(ref.title)}.” <i>${e(ref.source)}</i>${ref.volume ? ` ${e(ref.volume)}` : ""}${ref.issue ? `, no. ${e(ref.issue)}` : ""}${ref.year ? ` (${e(ref.year)})` : ""}${ref.pages ? `: ${e(ref.pages)}` : ""}.${doiLink(ref.doi)}`;
    default:
      return `${e(apaAuthors(names))} (${e(ref.year || "n.d.")}). ${e(ref.title)}. <i>${e(ref.source)}</i>${vol ? `, <i>${e(ref.volume)}</i>${ref.issue ? `(${e(ref.issue)})` : ""}` : ""}${ref.pages ? `, ${e(ref.pages)}` : ""}.${doiLink(ref.doi)}`;
  }
}

export function citationLabel(ref: Reference, index: number, style: CitationStyle) {
  if (isNumericStyle(style)) return `${index + 1}`;
  const names = ref.authors.map(parseName);
  const and = style === "apa" ? "&" : "and";
  const who = names.length === 0 ? "Anon." : names.length === 1 ? names[0].family : names.length === 2 ? `${names[0].family} ${and} ${names[1].family}` : `${names[0].family} et al.`;
  if (style === "chicago-notes") return `${who}, “${ref.title.split(/\s+/).slice(0, 4).join(" ")}”`;
  if (style === "chicago") return `${who} ${ref.year || "n.d."}`;
  return `${who}, ${ref.year || "n.d."}`;
}

export function firstFamily(ref: Reference) {
  return ref.authors.length ? parseName(ref.authors[0]).family : "";
}
