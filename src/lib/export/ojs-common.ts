import type { ArticleDTO, Reference } from "@/lib/types";

export const DOI_PATTERN = /^10\.\d{4,9}\/\S{1,200}$/;

export function plainText(value: string) {
  return value
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim();
}

export function dateParts(value: string) {
  const m = value.trim().match(/^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?/);
  if (!m) return null;
  return { year: m[1], month: m[2]?.padStart(2, "0") ?? "", day: m[3]?.padStart(2, "0") ?? "" };
}

export function isoDay(value: string) {
  const d = dateParts(value);
  return d?.month && d.day ? `${d.year}-${d.month}-${d.day}` : "";
}

export function normalizeOrcid(value: string) {
  const id = value.trim().replace(/^https?:\/\/(www\.)?orcid\.org\//i, "").toUpperCase();
  return /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(id) ? id : "";
}

export function normalizeDoi(value: string) {
  return value.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").replace(/^doi:\s*/i, "");
}

export function articleUrlPath(article: Pick<ArticleDTO, "doi" | "title" | "id">) {
  const doi = normalizeDoi(article.doi);
  const suffix = doi.includes("/") ? doi.slice(doi.indexOf("/") + 1) : "";
  const base = (suffix || article.title || article.id).toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[-.]+|[-.]+$/g, "").slice(0, 64);
  if (!base) return `a-${article.id.slice(-8)}`;
  return /^\d+$/.test(base) ? `a-${base}` : base;
}

export function citationText(ref: Reference) {
  if (ref.raw.trim()) return plainText(ref.raw);
  const vol = ref.volume ? `${ref.volume}${ref.issue ? `(${ref.issue})` : ""}` : "";
  return [ref.authors.join(", "), ref.year && `(${ref.year})`, ref.title, [ref.source, vol, ref.pages].filter(Boolean).join(", "), ref.doi && `https://doi.org/${normalizeDoi(ref.doi)}`]
    .map((part) => (part || "").trim().replace(/\.+$/, ""))
    .filter(Boolean)
    .join(". ");
}

export function abstractParagraphs(abstract: string) {
  return abstract
    .split(/\n{2,}|<\/p>\s*<p[^>]*>/)
    .map((p) => plainText(p))
    .filter(Boolean);
}

export type LandingContext = { baseUrl: string; journalPath: string; template: string };

export function landingUrl(ctx: LandingContext, article: Pick<ArticleDTO, "doi" | "title" | "id">) {
  const base = ctx.baseUrl.replace(/\/+$/, "");
  const template = ctx.template.trim() || (base && ctx.journalPath ? "{base}/index.php/{path}/article/view/{urlPath}" : "");
  if (!template) return "";
  return template
    .replaceAll("{base}", base)
    .replaceAll("{path}", encodeURIComponent(ctx.journalPath))
    .replaceAll("{urlPath}", articleUrlPath(article))
    .replaceAll("{doi}", normalizeDoi(article.doi));
}
