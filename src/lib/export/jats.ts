import type { ArticleDTO, JournalDTO, Reference } from "@/lib/types";
import { formatReference } from "@/lib/references/format";
import { replaceTokens } from "@/lib/tokens";
import {
  displayEquationNumbers,
  escXml,
  figureFile,
  linkCitations,
  noteNumbers,
  prefixMathml,
  prepareBody,
  supplementFile,
  uniqueAffiliations,
  xmlSafeEntities,
  type ExportOptions,
} from "@/lib/export/shared";
import { translationOf } from "@/lib/rtl";

const DOCTYPE =
  '<!DOCTYPE article PUBLIC "-//NLM//DTD JATS (Z39.96) Journal Publishing DTD with MathML3 v1.3 20210610//EN" "https://jats.nlm.nih.gov/publishing/1.3/JATS-journalpublishing1-3-mathml3.dtd">';

export const refId = (i: number) => `ref-${i + 1}`;

type Ctx = { article: ArticleDTO; notes: string[] };
let current: Ctx | null = null;

function tokensToJats(html: string) {
  if (!current) return html.replace(/⟦[^⟧]*⟧/g, "");
  const { article, notes } = current;
  return replaceTokens(html, (kind, id) => {
    if (kind === "fn") {
      const n = notes.indexOf(id) + 1;
      return n ? `<xref ref-type="fn" rid="fn-${n}"><sup>${n}</sup></xref>` : "";
    }
    const eq = article.equations.find((e) => e.id === id);
    return eq ? `<inline-formula id="if-${escXml(id)}">${prefixMathml(eq.mathml, false)}</inline-formula>` : "";
  });
}

export function inlineToJats(html: string, refs: Reference[]) {
  const linked = linkCitations(html, refs, (i, text) => `<xref ref-type="bibr" rid="${refId(i)}">${text}</xref>`);
  return tokensToJats(xmlSafeEntities(
    linked
      .replace(/<b>/g, "<bold>")
      .replace(/<\/b>/g, "</bold>")
      .replace(/<i>/g, "<italic>")
      .replace(/<\/i>/g, "</italic>")
      .replace(/<u>/g, "<underline>")
      .replace(/<\/u>/g, "</underline>")
      .replace(/<br>/g, " ")
      .replace(/<a href="([^"]*)">/g, '<ext-link ext-link-type="uri" xlink:href="$1">')
      .replace(/<\/a>/g, "</ext-link>"),
  ));
}

function listToJats(html: string, refs: Reference[]) {
  return inlineToJats(
    html
      .replace(/<ul>/g, '<list list-type="bullet">')
      .replace(/<ol>/g, '<list list-type="order">')
      .replace(/<\/(ul|ol)>/g, "</list>")
      .replace(/<li>/g, "<list-item><p>")
      .replace(/<\/li>/g, "</p></list-item>"),
    refs,
  );
}

function tableToJats(html: string, refs: Reference[]) {
  return inlineToJats(html.replace(/<br>/g, " "), refs).replace(/<br>/g, " ");
}

function isoDate(tag: string, attrs: string, value: string) {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "";
  return `<${tag} ${attrs} iso-8601-date="${value}"><day>${m[3]}</day><month>${m[2]}</month><year>${m[1]}</year></${tag}>`;
}

function referenceToJats(ref: Reference, i: number, originalOnly: boolean) {
  const mixed = `<mixed-citation>${escXml(ref.raw || [ref.authors.join(", "), ref.year, ref.title, ref.source].filter(Boolean).join(". "))}</mixed-citation>`;
  if (!ref.title || originalOnly) return `<ref id="${refId(i)}"><label>${i + 1}</label>${mixed}</ref>`;
  const names = ref.authors
    .map((a) => {
      const [surname, given] = a.includes(",") ? a.split(/,\s*/, 2) : [a, ""];
      return given ? `<name><surname>${escXml(surname)}</surname><given-names>${escXml(given)}</given-names></name>` : `<string-name>${escXml(surname)}</string-name>`;
    })
    .join("");
  const [fpage, lpage] = ref.pages.split(/[-–]/);
  const el = [
    names ? `<person-group person-group-type="author">${names}</person-group>` : "",
    `<article-title>${escXml(ref.title)}</article-title>`,
    ref.source ? `<source>${escXml(ref.source)}</source>` : "",
    ref.year ? `<year>${escXml(ref.year)}</year>` : "",
    ref.volume ? `<volume>${escXml(ref.volume)}</volume>` : "",
    ref.issue ? `<issue>${escXml(ref.issue)}</issue>` : "",
    fpage ? `<fpage>${escXml(fpage)}</fpage>` : "",
    lpage ? `<lpage>${escXml(lpage)}</lpage>` : "",
    ref.doi ? `<pub-id pub-id-type="doi">${escXml(ref.doi)}</pub-id>` : "",
    ref.url ? `<ext-link ext-link-type="uri" xlink:href="${escXml(ref.url)}">${escXml(ref.url)}</ext-link>` : "",
  ].join("");
  return `<ref id="${refId(i)}"><label>${i + 1}</label><citation-alternatives><element-citation publication-type="journal">${el}</element-citation>${mixed}</citation-alternatives></ref>`;
}

function front(article: ArticleDTO, journal: JournalDTO, options: ExportOptions) {
  const affs = uniqueAffiliations(article);
  const trans = translationOf(article);
  const contribs = article.authors
    .map((a, i) => {
      const aff = affs.indexOf(a.affiliation);
      const roles = a.credit
        .map((r) => `<role vocab="credit" vocab-identifier="https://credit.niso.org/" vocab-term="${escXml(r)}">${escXml(r)}</role>`)
        .join("");
      return `<contrib contrib-type="author"${a.corresponding ? ' corresp="yes"' : ""}>${
        a.orcid ? `<contrib-id contrib-id-type="orcid">https://orcid.org/${escXml(a.orcid)}</contrib-id>` : ""
      }<name name-style="western"><surname>${escXml(a.surname)}</surname>${a.given ? `<given-names>${escXml(a.given)}</given-names>` : ""}</name>${
        a.email ? `<email>${escXml(a.email)}</email>` : ""
      }${aff >= 0 ? `<xref ref-type="aff" rid="aff-${aff + 1}"><sup>${aff + 1}</sup></xref>` : ""}${roles}${
        a.corresponding ? `<xref ref-type="corresp" rid="cor-${i + 1}">*</xref>` : ""
      }</contrib>`;
    })
    .join("");
  const corresp = article.authors
    .map((a, i) => (a.corresponding && a.email ? `<corresp id="cor-${i + 1}">* Corresponding author: <email>${escXml(a.email)}</email></corresp>` : ""))
    .join("");
  const issn = [
    journal.issnPrint ? `<issn publication-format="print">${escXml(journal.issnPrint)}</issn>` : "",
    journal.issnOnline ? `<issn publication-format="electronic">${escXml(journal.issnOnline)}</issn>` : "",
  ].join("");
  const pages = article.fpage
    ? `<fpage>${escXml(article.fpage)}</fpage>${article.lpage ? `<lpage>${escXml(article.lpage)}</lpage>` : ""}`
    : article.elocationId
      ? `<elocation-id>${escXml(article.elocationId)}</elocation-id>`
      : "";
  const supplements = (options.supplements ?? [])
    .map((sup, i) => {
      const [type, subtype] = (sup.contentType || "application/octet-stream").split("/");
      return `<supplementary-material id="supp-${i + 1}" xlink:href="${escXml(supplementFile(sup, i))}" mimetype="${escXml(type)}" mime-subtype="${escXml(subtype ?? "octet-stream")}"><label>${escXml(sup.label || `Supplementary file ${i + 1}`)}</label>${sup.caption ? `<caption><p>${escXml(sup.caption)}</p></caption>` : ""}</supplementary-material>`;
    })
    .join("");
  const history = [isoDate("date", 'date-type="received"', article.received), isoDate("date", 'date-type="accepted"', article.accepted)].join("");
  const year = (article.published || new Date().toISOString()).slice(0, 4);
  const license = article.license || journal.license;
  return `<front><journal-meta><journal-id journal-id-type="publisher-id">${escXml(journal.abbreviation || journal.name)}</journal-id><journal-title-group><journal-title>${escXml(journal.name)}</journal-title>${
    journal.abbreviation ? `<abbrev-journal-title>${escXml(journal.abbreviation)}</abbrev-journal-title>` : ""
  }</journal-title-group>${issn}<publisher><publisher-name>${escXml(journal.publisher || journal.name)}</publisher-name></publisher></journal-meta><article-meta>${
    article.doi ? `<article-id pub-id-type="doi">${escXml(article.doi)}</article-id>` : ""
  }<title-group><article-title>${escXml(article.title || "Untitled")}</article-title>${article.subtitle ? `<subtitle>${escXml(article.subtitle)}</subtitle>` : ""}${
    trans?.title ? `<trans-title-group xml:lang="${escXml(trans.language)}"><trans-title>${escXml(trans.title)}</trans-title></trans-title-group>` : ""
  }</title-group>${
    contribs ? `<contrib-group>${contribs}</contrib-group>` : ""
  }${affs.map((a, i) => `<aff id="aff-${i + 1}"><label>${i + 1}</label>${escXml(a)}</aff>`).join("")}${corresp ? `<author-notes>${corresp}</author-notes>` : ""}${
    isoDate("pub-date", 'publication-format="electronic" date-type="pub"', article.published)
  }${article.volume ? `<volume>${escXml(article.volume)}</volume>` : ""}${article.issue ? `<issue>${escXml(article.issue)}</issue>` : ""}${pages}${supplements}${history ? `<history>${history}</history>` : ""}<permissions><copyright-statement>© ${year} The Author(s)</copyright-statement><copyright-year>${year}</copyright-year>${
    license ? `<license xlink:href="${escXml(license)}"><license-p>This article is distributed under the terms of the license at ${escXml(license)}.</license-p></license>` : ""
  }</permissions>${
    article.abstract ? `<abstract>${article.abstract.split(/\n{2,}/).map((p) => `<p>${escXml(p.trim())}</p>`).join("")}</abstract>` : ""
  }${
    trans?.abstract.trim() ? `<trans-abstract xml:lang="${escXml(trans.language)}">${trans.abstract.split(/\n{2,}/).filter((p) => p.trim()).map((p) => `<p>${escXml(p.trim())}</p>`).join("")}</trans-abstract>` : ""
  }${article.keywords.length ? `<kwd-group kwd-group-type="author" xml:lang="${escXml(article.language || journal.language || "en")}">${article.keywords.map((k) => `<kwd>${escXml(k)}</kwd>`).join("")}</kwd-group>` : ""}${
    trans?.keywords.length ? `<kwd-group kwd-group-type="author" xml:lang="${escXml(trans.language)}">${trans.keywords.map((k) => `<kwd>${escXml(k)}</kwd>`).join("")}</kwd-group>` : ""
  }</article-meta></front>`;
}

function body(article: ArticleDTO, journal: JournalDTO, options: ExportOptions) {
  const refs = article.references;
  const eqNumbers = displayEquationNumbers(article);
  const { items } = prepareBody(article.body);
  const out: string[] = [];
  const open: number[] = [];
  let secCount = 0;
  for (const item of items) {
    if (item.role === "heading") {
      const level = Math.max(1, Math.min(item.level || 1, 3));
      while (open.length && open[open.length - 1] >= level) {
        out.push("</sec>");
        open.pop();
      }
      out.push(`<sec id="sec-${++secCount}"><title>${inlineToJats(item.html, refs)}</title>`);
      open.push(level);
    } else if (item.role === "paragraph" || item.role === "caption") {
      out.push(`<p>${inlineToJats(item.html, refs)}</p>`);
    } else if (item.role === "list") {
      out.push(`<p>${listToJats(item.html, refs)}</p>`);
    } else if (item.role === "table") {
      out.push(`<table-wrap id="${item.xmlId}"><label>${escXml(item.label ?? "")}</label>${item.caption ? `<caption><p>${inlineToJats(item.caption, refs)}</p></caption>` : ""}${tableToJats(item.html, refs)}</table-wrap>`);
    } else if (item.role === "image") {
      const type = item.assetId ? options.assetTypes?.get(item.assetId) : undefined;
      const graphic = type ? `<graphic xlink:href="${escXml(figureFile(item.xmlId ?? "figure", type))}"/>` : "";
      out.push(`<fig id="${item.xmlId}"><label>${escXml(item.label ?? "")}</label>${item.caption ? `<caption><p>${inlineToJats(item.caption, refs)}</p></caption>` : ""}${graphic}</fig>`);
    } else if (item.role === "equation") {
      const id = item.html.match(/⟦m:([^⟧]+)⟧/)?.[1] ?? "";
      const eq = article.equations.find((e) => e.id === id);
      if (eq) out.push(`<disp-formula id="eq-${eqNumbers.get(id)}"><label>(${eqNumbers.get(id)})</label>${prefixMathml(eq.mathml, true)}</disp-formula>`);
    }
  }
  while (open.pop() !== undefined) out.push("</sec>");
  if (journal.refDisplay === "fallback" && refs.length) {
    out.push(`<sec sec-type="references-display" id="sec-refs-display"><title>References</title>${refs.map((r) => `<p>${xmlSafeEntities(formatReference(r, journal.citationStyle).replace(/<a [^>]*>|<\/a>/g, "").replace(/<i>/g, "<italic>").replace(/<\/i>/g, "</italic>").replace(/<b>/g, "<bold>").replace(/<\/b>/g, "</bold>"))}</p>`).join("")}</sec>`);
  }
  return `<body>${out.join("")}</body>`;
}

function back(article: ArticleDTO, journal: JournalDTO) {
  const { notes } = noteNumbers(article);
  const bodyNotes = notes.length ? `<fn-group content-type="footnotes">${notes.map((n, i) => `<fn id="fn-${i + 1}"><label>${i + 1}</label><p>${inlineToJats(n.html, article.references)}</p></fn>`).join("")}</fn-group>` : "";
  const d = article.declarations;
  const fn = (type: string, title: string, text: string) => (text ? `<fn fn-type="${type}"><p><bold>${title}.</bold> ${escXml(text)}</p></fn>` : "");
  const fns = [
    fn("con", "Author contributions", d.contributions),
    fn("coi-statement", "Conflict of interest", d.conflicts),
    fn("financial-disclosure", "Funding", d.funding),
    fn("other", "Ethics approval", d.ethics),
    fn("other", "Informed consent", d.consent),
    fn("other", "Use of generative AI", d.aiDisclosure),
  ].join("");
  return `<back>${d.acknowledgements ? `<ack><title>Acknowledgements</title><p>${escXml(d.acknowledgements)}</p></ack>` : ""}${
    d.dataAvailability ? `<notes notes-type="data-availability"><title>Data availability</title><p>${escXml(d.dataAvailability)}</p></notes>` : ""
  }${fns ? `<fn-group>${fns}</fn-group>` : ""}${bodyNotes}${
    article.references.length ? `<ref-list><title>References</title>${article.references.map((r, i) => referenceToJats(r, i, journal.refDisplay === "original")).join("")}</ref-list>` : ""
  }</back>`;
}

export function toJats(article: ArticleDTO, journal: JournalDTO, options: ExportOptions = {}) {
  const lang = escXml(article.language || journal.language || "en");
  current = { article, notes: noteNumbers(article).order };
  try {
    return `<?xml version="1.0" encoding="UTF-8"?>\n${DOCTYPE}\n<article xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:mml="http://www.w3.org/1998/Math/MathML" article-type="${escXml(article.articleType)}" dtd-version="1.3" xml:lang="${lang}">${front(article, journal, options)}${body(article, journal, options)}${back(article, journal)}</article>\n`;
  } finally {
    current = null;
  }
}

const STRUCT = "article|front|back|body|sec|trans-title-group|trans-abstract|disp-formula|supplementary-material|journal-meta|article-meta|contrib-group|contrib|ref-list|ref|fn-group|fn|table-wrap|fig|kwd-group|abstract|permissions|history|title-group|journal-title-group|author-notes|citation-alternatives|element-citation|person-group|list|list-item|table|thead|tbody|tr|ack|notes|publisher";
const BLOCK_LEAF = "p|title|trans-title|label|caption|aff|kwd|issn|journal-id|journal-title|abbrev-journal-title|article-id|article-title|subtitle|pub-date|date|volume|issue|fpage|lpage|elocation-id|copyright-statement|copyright-year|license|license-p|mixed-citation|corresp|graphic|th|td|name|contrib-id|email|role|xref|source|year|pub-id|ext-link|publisher-name|string-name|th";

export function prettyXml(xml: string) {
  const open = new RegExp(`^<(${STRUCT})[\\s>]`);
  const close = new RegExp(`^</(${STRUCT})>`);
  const breakBefore = new RegExp(`(?<!^)(<(?:/(?:${STRUCT})(?=>)|(?:${STRUCT})(?=[\\s>/])|(?:${BLOCK_LEAF.split("|").filter((t) => !["xref", "email", "ext-link", "role", "name", "contrib-id"].includes(t)).join("|")})(?=[\\s>/]))[^>]*>)`, "gm");
  let depth = 0;
  return xml
    .replace(breakBefore, "\n$1")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      if (close.test(line)) depth = Math.max(depth - 1, 0);
      const out = `${"  ".repeat(depth)}${line}`;
      if (open.test(line) && !line.endsWith("/>") && !new RegExp(`</(${STRUCT})>$`).test(line)) depth++;
      return out;
    })
    .join("\n");
}
