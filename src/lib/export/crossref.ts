import type { ArticleDTO, JournalDTO } from "@/lib/types";
import { authorName, escXml as esc } from "@/lib/export/shared";
import { abstractParagraphs, citationText, dateParts, DOI_PATTERN, isoDay, normalizeDoi, normalizeOrcid, plainText } from "@/lib/export/ojs-common";
import type { Problem } from "@/lib/export/ojs-types";

export const CROSSREF_SCHEMA = "5.3.1";

export type CrossrefHead = { batchId: string; depositorName: string; email: string; registrant: string; timestamp?: string };
export type CrossrefItem = { article: ArticleDTO; resourceUrl: string };
export type CrossrefIssue = { volume: string; issue: string; year: string; published: string; title: string };
export type CrossrefInput = { journal: JournalDTO; head: CrossrefHead; items: CrossrefItem[]; issue?: CrossrefIssue };

const ROOT_ATTRS = [
  `version="${CROSSREF_SCHEMA}"`,
  `xmlns="http://www.crossref.org/schema/${CROSSREF_SCHEMA}"`,
  'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"',
  'xmlns:jats="http://www.ncbi.nlm.nih.gov/JATS1"',
  'xmlns:ai="http://www.crossref.org/AccessIndicators.xsd"',
  `xsi:schemaLocation="http://www.crossref.org/schema/${CROSSREF_SCHEMA} https://www.crossref.org/schemas/crossref${CROSSREF_SCHEMA}.xsd"`,
].join(" ");

const tag = (name: string, value: string, attrs = "") => (value ? `<${name}${attrs ? ` ${attrs}` : ""}>${esc(value)}</${name}>` : "");
const lang = (code: string) => (/^[a-z]{2}$/.test(code) ? code : "");

export function crossrefTimestamp(date = new Date()) {
  return date.toISOString().replace(/\D/g, "").slice(0, 17);
}

function pubDate(value: string, fallbackYear: string, mediaType = "online") {
  const d = dateParts(value) ?? (fallbackYear ? dateParts(fallbackYear) : null);
  if (!d) return "";
  return `<publication_date media_type="${mediaType}">${tag("month", d.month)}${d.month ? tag("day", d.day) : ""}${tag("year", d.year)}</publication_date>`;
}

function contributors(article: ArticleDTO) {
  const people = article.authors.filter((a) => a.surname.trim() || a.given.trim());
  if (!people.length) return "";
  return `<contributors>${people
    .map((a, i) => {
      const surname = a.surname.trim() || a.given.trim();
      const given = a.surname.trim() ? a.given.trim() : "";
      const orcid = normalizeOrcid(a.orcid);
      return `<person_name sequence="${i === 0 ? "first" : "additional"}" contributor_role="author">${tag("given_name", given)}${tag("surname", surname)}${
        a.affiliation.trim() ? `<affiliations><institution>${tag("institution_name", a.affiliation.trim())}</institution></affiliations>` : ""
      }${orcid ? `<ORCID authenticated="false">https://orcid.org/${orcid}</ORCID>` : ""}</person_name>`;
    })
    .join("")}</contributors>`;
}

function abstract(article: ArticleDTO) {
  const paras = abstractParagraphs(article.abstract);
  return paras.length ? `<jats:abstract>${paras.map((p) => `<jats:p>${esc(p)}</jats:p>`).join("")}</jats:abstract>` : "";
}

function citations(article: ArticleDTO) {
  const refs = article.references.filter((r) => r.raw.trim() || r.title.trim() || r.doi.trim());
  if (!refs.length) return "";
  return `<citation_list>${refs
    .map((r, i) => {
      const doi = normalizeDoi(r.doi);
      const text = citationText(r);
      return `<citation key="ref${i + 1}">${DOI_PATTERN.test(doi) ? tag("doi", doi) : ""}${tag("unstructured_citation", text)}</citation>`;
    })
    .join("")}</citation_list>`;
}

function articleXml(item: CrossrefItem, journal: JournalDTO, issue?: CrossrefIssue) {
  const { article, resourceUrl } = item;
  const language = lang(article.language || journal.language);
  const license = (article.license || journal.license).trim();
  const date = pubDate(article.published || issue?.published || "", issue?.year ?? "");
  const pages = article.fpage ? `<pages>${tag("first_page", article.fpage)}${tag("last_page", article.lpage)}</pages>` : "";
  const item_ = article.elocationId ? `<publisher_item><item_number item_number_type="article_number">${esc(article.elocationId)}</item_number></publisher_item>` : "";
  const start = isoDay(article.published || issue?.published || "");
  const ai = license ? `<ai:program name="AccessIndicators"><ai:license_ref applies_to="vor"${start ? ` start_date="${start}"` : ""}>${esc(license)}</ai:license_ref></ai:program>` : "";
  return `<journal_article publication_type="full_text"${language ? ` language="${language}"` : ""}><titles>${tag("title", plainText(article.title))}${tag("subtitle", plainText(article.subtitle))}</titles>${contributors(article)}${abstract(article)}${date}${pages}${item_}${ai}<doi_data>${tag("doi", normalizeDoi(article.doi))}${tag("resource", resourceUrl)}</doi_data>${citations(article)}</journal_article>`;
}

function journalMetadata(journal: JournalDTO) {
  const language = lang(journal.language);
  return `<journal_metadata${language ? ` language="${language}"` : ""}>${tag("full_title", journal.name)}${tag("abbrev_title", journal.abbreviation)}${tag("issn", journal.issnOnline, 'media_type="electronic"')}${tag("issn", journal.issnPrint, 'media_type="print"')}</journal_metadata>`;
}

function issueXml(items: CrossrefItem[], issue?: CrossrefIssue) {
  const first = items[0]?.article;
  const volume = issue?.volume || first?.volume || "";
  const number = issue?.issue || first?.issue || "";
  const date = pubDate(issue?.published || first?.published || "", issue?.year ?? "");
  if (!date || (!volume && !number)) return "";
  return `<journal_issue>${date}${volume ? `<journal_volume>${tag("volume", volume)}</journal_volume>` : ""}${tag("issue", number)}</journal_issue>`;
}

export function crossrefXml({ journal, head, items, issue }: CrossrefInput) {
  const headXml = `<head>${tag("doi_batch_id", head.batchId)}${tag("timestamp", head.timestamp ?? crossrefTimestamp())}<depositor>${tag("depositor_name", head.depositorName)}${tag("email_address", head.email)}</depositor>${tag("registrant", head.registrant)}</head>`;
  const body = `<body><journal>${journalMetadata(journal)}${issueXml(items, issue)}${items.map((i) => articleXml(i, journal, issue)).join("")}</journal></body>`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<doi_batch ${ROOT_ATTRS}>${headXml}${body}</doi_batch>\n`;
}

export function crossrefProblems({ journal, head, items, issue }: Omit<CrossrefInput, "head"> & { head: Omit<CrossrefHead, "batchId"> }): Problem[] {
  const out: Problem[] = [];
  const err = (message: string, where?: string) => out.push({ severity: "error", message, where });
  const warn = (message: string, where?: string) => out.push({ severity: "warning", message, where });
  if (!journal.name.trim()) err("The journal needs a name (full_title).", "Journal settings");
  if (!journal.issnOnline && !journal.issnPrint) err("Add the journal’s print or online ISSN. Crossref needs it to identify the journal.", "Journal settings");
  if (!head.depositorName.trim()) err("Add a depositor name.", "Integrations › Crossref");
  if (!/^\S+@\S+\.\S+$/.test(head.email.trim())) err("Add an email address for deposit notices.", "Integrations › Crossref");
  if (!head.registrant.trim()) err("Add the registrant (your organisation’s name).", "Integrations › Crossref");
  if (!items.length) err("There are no articles to deposit.");
  const seen = new Set<string>();
  for (const { article, resourceUrl } of items) {
    const where = items.length > 1 ? article.title || "Untitled article" : undefined;
    const doi = normalizeDoi(article.doi);
    if (!plainText(article.title)) err("The article has no title.", where);
    if (!doi) err("The article has no DOI. Add one in Details.", where);
    else if (!DOI_PATTERN.test(doi)) err(`“${doi}” doesn’t look like a DOI (10.prefix/suffix).`, where);
    else {
      if (journal.doiPrefix && !doi.startsWith(`${journal.doiPrefix}/`)) warn(`The DOI doesn’t start with the journal prefix ${journal.doiPrefix}.`, where);
      if (seen.has(doi)) err(`The DOI ${doi} is used twice in this deposit.`, where);
      seen.add(doi);
    }
    if (!resourceUrl) out.push({ severity: "error", message: "There is no landing page URL. Set up OJS in Integrations or type the URL.", where, code: "landing" });
    else if (!/^https?:\/\/[^\s/]+\.[^\s]+$/.test(resourceUrl)) out.push({ severity: "error", message: `“${resourceUrl}” isn’t a full web address.`, where, code: "landing" });
    if (!dateParts(article.published || issue?.published || issue?.year || "")) err("Add a publication date (at least the year).", where);
    if (!article.authors.length) warn("No authors are listed.", where);
    article.authors.forEach((a, i) => {
      if (!a.surname.trim() && !a.given.trim()) err(`Author ${i + 1} has no name.`, where);
      if (a.orcid.trim() && !normalizeOrcid(a.orcid)) warn(`${authorName(a) || `Author ${i + 1}`}: the ORCID iD is malformed and will be left out.`, where);
    });
    if (!article.abstract.trim()) warn("No abstract. It’s optional but helps discovery.", where);
    if (!article.references.length) warn("No references, so Crossref can’t link citations.", where);
    if (!article.fpage && !article.elocationId) warn("No pages or article number.", where);
    if (!(article.license || journal.license)) warn("No license URL, so Crossref won’t show the reuse terms.", where);
    if (!article.volume && !article.issue && !issue) warn("No volume or issue, so the deposit won’t include issue details.", where);
  }
  return out;
}
