import type { ArticleDTO, JournalDTO } from "@/lib/types";
import { escXml as esc } from "@/lib/export/shared";
import { abstractParagraphs, citationText, dateParts, DOI_PATTERN, isoDay, normalizeDoi, normalizeOrcid, plainText } from "@/lib/export/ojs-common";
import type { OjsVersionName, Problem } from "@/lib/export/ojs-types";

export type NativeOptions = { version: OjsVersionName; locale: string; sectionRef: string; authorGroupRef: string; genre: string; uploader: string };
export type NativeFile = { name: string; label: string; mime: string; genre: string; data: Buffer; galley: boolean };
export type NativeIssue = { volume: string; number: string; year: string; title: string; published: string };
export type NativeArticle = { article: ArticleDTO; journal: JournalDTO; files: NativeFile[]; urlPath: string };

const ROOT = 'xmlns="http://pkp.sfu.ca" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://pkp.sfu.ca native.xsd"';
const STATUS = { queued: 1, published: 3, scheduled: 5 } as const;

export function defaultLocale(version: OjsVersionName, language: string) {
  const code = /^[a-z]{2}$/.test(language) ? language : "en";
  if (version !== "3.3") return code;
  return code === "en" ? "en_US" : `${code}_${code.toUpperCase()}`;
}

const today = () => new Date().toISOString().slice(0, 10);

class Ids {
  private n = 0;
  next() {
    return ++this.n;
  }
}

function localized(name: string, value: string, locale: string) {
  return value ? `<${name} locale="${esc(locale)}">${esc(value)}</${name}>` : "";
}

function keywords(list: string[], o: NativeOptions) {
  const words = list.map((k) => k.trim()).filter(Boolean);
  if (!words.length) return "";
  const item = (k: string) => (o.version === "3.5" ? `<keyword><name>${esc(k)}</name></keyword>` : `<keyword>${esc(k)}</keyword>`);
  return `<keywords locale="${esc(o.locale)}">${words.map(item).join("")}</keywords>`;
}

function authors(article: ArticleDTO, o: NativeOptions, ids: Ids) {
  const people = article.authors.filter((a) => a.given.trim() || a.surname.trim());
  if (!people.length) return "";
  const primary = Math.max(0, people.findIndex((a) => a.corresponding));
  return `<authors>${people
    .map((a, i) => {
      const given = a.given.trim() || a.surname.trim();
      const family = a.given.trim() ? a.surname.trim() : "";
      const aff = a.affiliation.trim();
      const affiliation = !aff ? "" : o.version === "3.5" ? `<affiliation>${localized("name", aff, o.locale)}</affiliation>` : localized("affiliation", aff, o.locale);
      const orcid = normalizeOrcid(a.orcid);
      return `<author include_in_browse="true" user_group_ref="${esc(o.authorGroupRef)}" seq="${i}" id="${ids.next()}"${i === primary ? ' primary_contact="true"' : ""}>${localized("givenname", given, o.locale)}${localized("familyname", family, o.locale)}${affiliation}<email>${esc(a.email.trim())}</email>${orcid ? `<orcid>https://orcid.org/${orcid}</orcid>` : ""}</author>`;
    })
    .join("")}</authors>`;
}

function issueIdentification(issue: NativeIssue | undefined, o: NativeOptions) {
  if (!issue) return "";
  const volume = /^\d+$/.test(issue.volume) ? `<volume>${issue.volume}</volume>` : "";
  const number = issue.number ? `<number>${esc(issue.number)}</number>` : "";
  const year = /^\d{4}$/.test(issue.year) ? `<year>${issue.year}</year>` : "";
  const title = localized("title", issue.title, o.locale);
  return volume || number || year || title ? `<issue_identification>${volume}${number}${year}${title}</issue_identification>` : "";
}

function articleXml(a: NativeArticle, o: NativeOptions, ids: Ids, issue: NativeIssue | undefined, status: number) {
  const { article, journal } = a;
  const L = o.locale;
  const published = isoDay(article.published || issue?.published || "");
  const year = dateParts(article.published || issue?.year || "")?.year ?? "";
  const files = a.files.map((f) => ({ ...f, id: ids.next(), fileId: ids.next() }));
  const submissionFiles = files
    .map((f) => {
      const ext = f.name.split(".").pop() ?? "bin";
      return `<submission_file id="${f.id}" file_id="${f.fileId}" stage="proof" genre="${esc(f.genre)}" viewable="false" created_at="${today()}" updated_at="${today()}"${o.uploader ? ` uploader="${esc(o.uploader)}"` : ""}>${localized("name", f.name, L)}<file id="${f.fileId}" filesize="${f.data.length}" extension="${esc(ext)}"><embed encoding="base64" mime_type="${esc(f.mime)}">${f.data.toString("base64")}</embed></file></submission_file>`;
    })
    .join("");
  const galleys = files
    .filter((f) => f.galley)
    .map((f, i) => `<article_galley locale="${esc(L)}" approved="true">${localized("name", f.label, L)}<seq>${i}</seq><submission_file_ref id="${f.id}"/></article_galley>`)
    .join("");
  const doi = normalizeDoi(article.doi);
  const abstract = abstractParagraphs(article.abstract).map((p) => `<p>${esc(p)}</p>`).join("");
  const license = (article.license || journal.license).trim();
  const refs = article.references.map(citationText).filter(Boolean);
  const pages = article.fpage ? `${article.fpage}${article.lpage ? `-${article.lpage}` : ""}` : article.elocationId;
  const pubAttrs = [o.version === "3.3" ? `locale="${esc(L)}"` : "", 'version="1"', `status="${status}"`, `url_path="${esc(a.urlPath)}"`, 'seq="0"', published && status !== STATUS.queued ? `date_published="${published}"` : "", `section_ref="${esc(o.sectionRef)}"`, 'access_status="0"']
    .filter(Boolean)
    .join(" ");
  const publication = `<publication ${pubAttrs}>${DOI_PATTERN.test(doi) ? `<id type="doi" advice="update">${esc(doi)}</id>` : ""}${localized("title", plainText(article.title) || "Untitled", L)}${localized("subtitle", plainText(article.subtitle), L)}${
    abstract ? `<abstract locale="${esc(L)}">${esc(abstract)}</abstract>` : ""
  }${license ? `<licenseUrl>${esc(license)}</licenseUrl>` : ""}${year ? `<copyrightYear>${year}</copyrightYear>` : ""}${keywords(article.keywords, o)}${authors(article, o, ids)}${galleys}${
    refs.length ? `<citations>${refs.map((r) => `<citation>${esc(r)}</citation>`).join("")}</citations>` : ""
  }${issueIdentification(issue, o)}${pages ? `<pages>${esc(pages)}</pages>` : ""}</publication>`;
  const progress = o.version === "3.3" ? "0" : "";
  return `<article locale="${esc(L)}" date_submitted="${isoDay(article.received) || today()}" status="${status}" submission_progress="${progress}" stage="production">${submissionFiles}${publication}</article>`;
}

function articleIssue(article: ArticleDTO): NativeIssue | undefined {
  if (!article.volume && !article.issue) return undefined;
  return { volume: article.volume, number: article.issue, year: dateParts(article.published)?.year ?? "", title: "", published: article.published };
}

export function nativeArticleDocument(a: NativeArticle, o: NativeOptions) {
  const issue = articleIssue(a.article);
  const body = articleXml(a, o, new Ids(), issue, issue ? STATUS.scheduled : STATUS.queued);
  return `<?xml version="1.0" encoding="utf-8"?>\n${body.replace("<article ", `<article ${ROOT} `)}\n`;
}

export function nativeIssueDocument(issue: NativeIssue, items: NativeArticle[], o: NativeOptions, sectionTitle = "Articles") {
  const ids = new Ids();
  const published = isoDay(issue.published);
  const section = `<sections><section ref="${esc(o.sectionRef)}" seq="0">${localized("abbrev", o.sectionRef, o.locale)}${localized("title", sectionTitle, o.locale)}</section></sections>`;
  const articles = items.map((a) => articleXml(a, o, ids, issue, STATUS.scheduled)).join("");
  return `<?xml version="1.0" encoding="utf-8"?>\n<issue ${ROOT} published="0" current="0" access_status="1">${issueIdentification(issue, o)}${published ? `<date_published>${published}</date_published>` : ""}${section}<articles>${articles}</articles></issue>\n`;
}

export function ojsProblems(items: NativeArticle[], o: NativeOptions, issue?: NativeIssue): Problem[] {
  const out: Problem[] = [];
  const err = (message: string, where?: string) => out.push({ severity: "error", message, where });
  const warn = (message: string, where?: string) => out.push({ severity: "warning", message, where });
  if (!o.sectionRef.trim()) err("Set the OJS section abbreviation (for example ART).", "Integrations › OJS");
  if (!o.authorGroupRef.trim()) err("Set the OJS author role name (usually “Author”).", "Integrations › OJS");
  if (issue) {
    if (issue.volume && !/^\d+$/.test(issue.volume)) warn(`OJS stores the volume as a number, so “${issue.volume}” is left out.`, "Issue");
    if (!issue.volume && !issue.number && !issue.year) err("Give the issue a volume, number or year so OJS can identify it.", "Issue");
  }
  if (!items.length) err("There are no articles in this package.");
  for (const { article } of items) {
    const where = items.length > 1 ? article.title || "Untitled article" : undefined;
    if (!plainText(article.title)) err("The article has no title.", where);
    if (!article.authors.length) warn("No authors are listed. OJS imports it without contributors.", where);
    const missingEmail = article.authors.filter((a) => !a.email.trim()).length;
    if (missingEmail) warn(`${missingEmail} author${missingEmail === 1 ? " has" : "s have"} no email. OJS normally expects one for every contributor.`, where);
    if (!article.abstract.trim()) warn("No abstract.", where);
    if (article.doi && !DOI_PATTERN.test(normalizeDoi(article.doi))) warn("The DOI looks malformed and is left out of the package.", where);
    if (!issue && !article.volume && !article.issue) warn("No volume or issue. The article imports into Production, unscheduled.", where);
  }
  return out;
}
