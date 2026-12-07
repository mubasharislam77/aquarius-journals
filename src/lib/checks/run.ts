import { XMLValidator } from "fast-xml-parser";
import type { ArticleDTO, JournalDTO } from "@/lib/types";
import { isValidDoi } from "@/lib/references/parse";
import { isEmail, isValidIssn, isValidOrcid } from "@/lib/validators";
import { citedReferenceIndexes } from "@/lib/export/shared";
import { validateJats } from "@/lib/checks/schema";
import { articleXml } from "@/lib/export/build";
import type { ExportBundle } from "@/lib/export/load";
import { footnoteOrder } from "@/lib/tokens";
import { translationChecks } from "@/lib/checks/translation";

export type CheckSeverity = "error" | "warning" | "pass";
export type CheckStep = "details" | "authors" | "manuscript" | "references" | "declarations" | "supplements" | "xml" | "export" | "journal";
export type Check = { id: string; severity: CheckSeverity; area: string; message: string; step: CheckStep };


export async function runChecks(bundle: ExportBundle): Promise<Check[]> {
  const { article, journal } = bundle;
  const checks = contentChecks(article, journal);
  const add = (id: string, ok: boolean, severity: Exclude<CheckSeverity, "pass">, area: string, bad: string, good: string, step: CheckStep) =>
    checks.push({ id, severity: ok ? "pass" : severity, area, message: ok ? good : bad, step });

  const unlabelled = bundle.supplements.filter((s) => !s.label.trim()).length;
  if (bundle.supplements.length) add("supp-labels", unlabelled === 0, "warning", "Supplements", `${unlabelled} supplementary file(s) have no label.`, `${bundle.supplements.length} supplementary file(s), all labelled.`, "supplements");

  const xml = articleXml(bundle);
  if (article.xmlSource.enabled) {
    checks.push({ id: "xml-source", severity: "warning", area: "JATS XML", message: "Exports use the hand-edited XML. Changes made in the other steps are not in it until you reload it from the article.", step: "xml" });
  }
  const wellFormed = XMLValidator.validate(xml.replace(/<!DOCTYPE[^>]*>/, ""));
  add("xml", wellFormed === true, "error", "JATS XML", wellFormed === true ? "" : `XML is not well formed: ${wellFormed.err.msg} (line ${wellFormed.err.line}).`, "JATS XML is well formed.", "xml");
  if (wellFormed === true) {
    const schema = await validateJats(xml);
    if (schema.available) {
      const noIssn = !bundle.journal.issnOnline && !bundle.journal.issnPrint;
      const errors = noIssn ? schema.errors.filter((e) => !/journal-title-group|journal-meta|publisher|issn/.test(e.message)) : schema.errors;
      const first = errors[0];
      add("jats-schema", schema.valid || errors.length === 0, "error", "JATS XML", `XML does not match the JATS 1.3 schema${first ? `: ${first.message}${first.line ? ` (line ${first.line})` : ""}` : ""}.`, "XML is valid against the JATS 1.3 Publishing schema (with MathML 3).", "xml");
    }
  }
  return checks;
}

function contentChecks(article: ArticleDTO, journal: JournalDTO): Check[] {
  const checks: Check[] = [];
  const add = (id: string, ok: boolean, severity: Exclude<CheckSeverity, "pass">, area: string, bad: string, good: string, step: CheckStep) =>
    checks.push({ id, severity: ok ? "pass" : severity, area, message: ok ? good : bad, step });

  add("title", article.title.trim().length > 0, "error", "Details", "The article has no title.", "Title is set.", "details");
  add("abstract", article.abstract.trim().split(/\s+/).length >= 50, "warning", "Details", "The abstract is missing or shorter than 50 words.", "Abstract is present.", "details");
  add("keywords", article.keywords.length >= 3 && article.keywords.length <= 10, "warning", "Details", "Most journals expect 3–10 keywords.", `${article.keywords.length} keywords.`, "details");
  add("doi", !article.doi || isValidDoi(article.doi), "error", "Details", `DOI “${article.doi}” is not valid (it should look like 10.xxxx/...).`, article.doi ? "DOI is well formed." : "No DOI yet (optional until publishing).", "details");
  if (journal.doiPrefix && article.doi && !article.doi.startsWith(journal.doiPrefix)) {
    checks.push({ id: "doi-prefix", severity: "warning", area: "Details", message: `DOI does not start with the journal prefix ${journal.doiPrefix}.`, step: "details" });
  }
  add("pub-date", /^\d{4}-\d{2}-\d{2}$/.test(article.published), "warning", "Details", "Publication date is not set.", "Publication date is set.", "details");
  add("pages", Boolean(article.fpage || article.elocationId), "warning", "Details", "Add page numbers or an article number.", "Pages or article number set.", "details");
  checks.push(...translationChecks(article));

  add("authors", article.authors.length > 0, "error", "Authors", "No authors have been added.", `${article.authors.length} author(s).`, "authors");
  article.authors.forEach((a, i) => {
    const who = [a.given, a.surname].filter(Boolean).join(" ") || `Author ${i + 1}`;
    if (!a.surname.trim()) checks.push({ id: `author-${i}-surname`, severity: "error", area: "Authors", message: `${who} has no surname.`, step: "authors" });
    if (a.orcid && !isValidOrcid(a.orcid)) checks.push({ id: `author-${i}-orcid`, severity: "error", area: "Authors", message: `${who}: ORCID iD ${a.orcid} fails its checksum.`, step: "authors" });
    if (a.email && !isEmail(a.email)) checks.push({ id: `author-${i}-email`, severity: "error", area: "Authors", message: `${who}: email address is not valid.`, step: "authors" });
    if (!a.affiliation.trim()) checks.push({ id: `author-${i}-aff`, severity: "warning", area: "Authors", message: `${who} has no affiliation.`, step: "authors" });
  });
  const corresponding = article.authors.filter((a) => a.corresponding);
  add("corresp", corresponding.length > 0 && corresponding.every((a) => isEmail(a.email)), "error", "Authors", "Mark a corresponding author and give their email.", "Corresponding author has an email.", "authors");
  const withCredit = article.authors.filter((a) => a.credit.length > 0).length;
  add("credit", !article.authors.length || withCredit === article.authors.length, "warning", "Authors", `${article.authors.length - withCredit} author(s) have no CRediT roles.`, "Every author has CRediT roles.", "authors");

  const headings = article.body.filter((b) => b.role === "heading").length;
  const words = article.body.reduce((n, b) => n + b.text.split(/\s+/).filter(Boolean).length, 0);
  add("body", words > 300, "error", "Manuscript", "The manuscript body is empty or very short.", `${words.toLocaleString()} words in the body.`, "manuscript");
  add("headings", headings > 0, "warning", "Manuscript", "The body has no section headings.", `${headings} section headings.`, "manuscript");
  const images = article.body.filter((b) => b.role === "image");
  const captionless = images.filter((img) => {
    const i = article.body.indexOf(img);
    return article.body[i + 1]?.role !== "caption" && article.body[i - 1]?.role !== "caption";
  }).length;
  if (images.length) add("captions", captionless === 0, "warning", "Manuscript", `${captionless} figure(s) have no caption.`, "Every figure has a caption.", "manuscript");

  add("refs", article.references.length > 0, "warning", "References", "No references have been added.", `${article.references.length} references.`, "references");
  const badDoi = article.references.filter((r) => r.doi && !isValidDoi(r.doi)).length;
  add("ref-doi", badDoi === 0, "error", "References", `${badDoi} reference(s) have a malformed DOI.`, "All reference DOIs are well formed.", "references");
  const unstructured = article.references.filter((r) => !r.title || !r.year).length;
  if (article.references.length) add("ref-struct", unstructured === 0, "warning", "References", `${unstructured} reference(s) are missing a title or year.`, "All references are structured.", "references");
  const seen = new Map<string, number>();
  article.references.forEach((r) => {
    const key = (r.doi || `${r.title}|${r.year}`).toLowerCase().replace(/\W/g, "");
    if (key.length > 4) seen.set(key, (seen.get(key) ?? 0) + 1);
  });
  const dupes = [...seen.values()].filter((n) => n > 1).length;
  add("ref-dupes", dupes === 0, "warning", "References", `${dupes} reference(s) appear more than once.`, "No duplicate references.", "references");
  if (article.references.length && words > 0) {
    const cited = citedReferenceIndexes(article);
    const uncited = article.references.length - cited.size;
    add("ref-cited", uncited === 0, "warning", "References", `${uncited} reference(s) are never cited in the text.`, "Every reference is cited in the text.", "references");
  }

  const d = article.declarations;
  add("coi", d.conflicts.trim().length > 0, "warning", "Declarations", "Add a conflict-of-interest statement.", "Conflict-of-interest statement present.", "declarations");
  add("funding", d.funding.trim().length > 0, "warning", "Declarations", "Add a funding statement (or “No funding was received”).", "Funding statement present.", "declarations");

  const issns = [journal.issnOnline, journal.issnPrint].filter(Boolean);
  if (!issns.length) add("issn", false, "error", "Journal", "The journal has no ISSN. JATS XML requires at least one; add it in the journal settings.", "", "journal");
  else add("issn", issns.every(isValidIssn), "warning", "Journal", "The journal ISSN fails its checksum.", "Journal ISSN is valid.", "journal");

  const used = new Set<string>();
  for (const b of article.body) for (const m of b.html.matchAll(/⟦m:([^⟧]+)⟧/g)) used.add(m[1]);
  const missingEq = [...used].filter((id) => !article.equations.some((e) => e.id === id && e.mathml)).length;
  if (used.size) add("equations", missingEq === 0, "error", "Manuscript", `${missingEq} equation(s) are empty or missing.`, `${used.size} equation(s) with MathML.`, "manuscript");
  const notes = footnoteOrder(article.body.map((b) => b.html));
  const emptyNotes = notes.filter((id) => !article.footnotes.find((f) => f.id === id)?.html.trim()).length;
  if (notes.length) add("footnotes", emptyNotes === 0, "warning", "Manuscript", `${emptyNotes} footnote(s) have no text.`, `${notes.length} footnote(s).`, "manuscript");
  const imagesMissing = article.body.filter((b) => b.role === "image" && !b.assetId).length;
  if (imagesMissing) checks.push({ id: "image-missing", severity: "error", area: "Manuscript", message: `${imagesMissing} figure block(s) have no image uploaded.`, step: "manuscript" });

  return checks;
}

export function summarize(checks: Check[]) {
  const errors = checks.filter((c) => c.severity === "error").length;
  const warnings = checks.filter((c) => c.severity === "warning").length;
  const passed = checks.filter((c) => c.severity === "pass").length;
  const score = checks.length ? Math.round(((passed + warnings * 0.5) / checks.length) * 100) : 0;
  return { errors, warnings, passed, score };
}
