import type { ArticleDTO, JournalDTO } from "@/lib/types";
import { ARTICLE_TYPES } from "@/lib/types";
import { formatReference } from "@/lib/references/format";
import { replaceTokens } from "@/lib/tokens";
import { authorName, displayEquationNumbers, escXml as esc, linkCitations, noteNumbers, pageRange, prepareBody, uniqueAffiliations, type ExportOptions } from "@/lib/export/shared";
import { CLASSIC_OVERRIDES } from "@/lib/export/templates";
import { dirFor, isRtl, translationOf } from "@/lib/rtl";
import { galleyLabels, rtlGalleyCss } from "@/lib/export/rtl";

export type AssetResolver = (assetId: string) => string;

const cleanMath = (mathml: string) => mathml.replace(/\s(class|style)="[^"]*"/g, "");

function inline(html: string, article: ArticleDTO) {
  const order = noteNumbers(article).order;
  const linked = linkCitations(html, article.references, (i, text) => `<a class="xref" href="#ref-${i + 1}">${text}</a>`);
  return replaceTokens(linked, (kind, id) => {
    if (kind === "fn") {
      const n = order.indexOf(id) + 1;
      return n ? `<sup class="fnref"><a id="fnref-${n}" href="#fn-${n}">${n}</a></sup>` : "";
    }
    const eq = article.equations.find((e) => e.id === id);
    return eq ? cleanMath(eq.mathml) : "";
  });
}

function meta(name: string, content: string) {
  return content ? `<meta name="${name}" content="${esc(content)}">` : "";
}

function scholarMeta(article: ArticleDTO, journal: JournalDTO) {
  const date = article.published.replace(/-/g, "/");
  return [
    meta("citation_title", article.title),
    ...article.authors.map((a) => meta("citation_author", [a.surname, a.given].filter(Boolean).join(", ")) + meta("citation_author_institution", a.affiliation) + meta("citation_author_orcid", a.orcid)),
    meta("citation_journal_title", journal.name),
    meta("citation_journal_abbrev", journal.abbreviation),
    meta("citation_issn", journal.issnOnline || journal.issnPrint),
    meta("citation_publisher", journal.publisher),
    meta("citation_publication_date", date),
    meta("citation_volume", article.volume),
    meta("citation_issue", article.issue),
    meta("citation_firstpage", article.fpage || article.elocationId),
    meta("citation_lastpage", article.lpage),
    meta("citation_doi", article.doi),
    meta("citation_language", article.language),
    meta("citation_keywords", article.keywords.join("; ")),
    meta("citation_abstract", article.abstract.slice(0, 2000)),
    meta("DC.title", article.title),
    meta("DC.title.alternative", translationOf(article)?.title ?? ""),
    meta("DC.identifier", article.doi ? `https://doi.org/${article.doi}` : ""),
    meta("description", article.abstract.slice(0, 300)),
  ].join("\n");
}

function bodyHtml(article: ArticleDTO, asset: AssetResolver) {
  const { items } = prepareBody(article.body);
  const eqNumbers = displayEquationNumbers(article);
  return items
    .map((item) => {
      if (item.role === "heading") {
        const level = Math.max(1, Math.min(item.level || 1, 3)) + 1;
        return `<h${level}>${inline(item.html, article)}</h${level}>`;
      }
      if (item.role === "paragraph" || item.role === "caption") return `<p>${inline(item.html, article)}</p>`;
      if (item.role === "list") return inline(item.html, article);
      if (item.role === "equation") {
        const id = item.html.match(/⟦m:([^⟧]+)⟧/)?.[1] ?? "";
        const eq = article.equations.find((e) => e.id === id);
        return eq ? `<div class="disp-formula" id="eq-${eqNumbers.get(id)}">${cleanMath(eq.mathml).replace(/^<math\b(?![^>]*display=)/, '<math display="block"')}<span class="eq-label">(${eqNumbers.get(id)})</span></div>` : "";
      }
      const caption = `<figcaption><strong>${esc(item.label ?? "")}.</strong> ${inline(item.caption ?? "", article)}</figcaption>`;
      if (item.role === "table") return `<figure class="table" id="${item.xmlId}">${caption}<div class="table-scroll">${inline(item.html, article)}</div></figure>`;
      const src = item.assetId ? asset(item.assetId) : "";
      return `<figure id="${item.xmlId}">${src ? `<img src="${esc(src)}" alt="${esc(item.caption?.replace(/<[^>]+>/g, "") || item.label || "Figure")}">` : ""}${caption}</figure>`;
    })
    .join("\n");
}

function declarations(article: ArticleDTO) {
  const d = article.declarations;
  const rows: [string, string][] = [
    ["Author contributions", d.contributions],
    ["Conflict of interest", d.conflicts],
    ["Funding", d.funding],
    ["Data availability", d.dataAvailability],
    ["Ethics approval", d.ethics],
    ["Informed consent", d.consent],
    ["Use of generative AI", d.aiDisclosure],
    ["Acknowledgements", d.acknowledgements],
  ];
  const filled = rows.filter(([, v]) => v.trim());
  if (!filled.length) return "";
  return `<section class="declarations"><h2>${galleyLabels(article.language).declarations}</h2>${filled.map(([k, v]) => `<h3>${k}</h3><p>${esc(v)}</p>`).join("")}</section>`;
}

function notes(article: ArticleDTO) {
  const { notes } = noteNumbers(article);
  if (!notes.length) return "";
  return `<section class="notes"><h2>${galleyLabels(article.language).notes}</h2><ol>${notes.map((n, i) => `<li id="fn-${i + 1}">${inline(n.html, article)} <a class="back" href="#fnref-${i + 1}" aria-label="Back to text">↩</a></li>`).join("")}</ol></section>`;
}

function supplements(options: ExportOptions) {
  const list = options.supplements ?? [];
  if (!list.length) return "";
  const size = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
  return `<section class="supplements"><h2>Supplementary material</h2><ul>${list
    .map((s) => `<li><a href="${esc(options.supplementHref?.(s) ?? "#")}" download>${esc(s.label || s.name)}</a> <span>${esc(s.name)} · ${size(s.size)}</span>${s.caption ? `<p>${esc(s.caption)}</p>` : ""}</li>`)
    .join("")}</ul></section>`;
}

function translatedAbstract(article: ArticleDTO) {
  const t = translationOf(article);
  if (!t || (!t.abstract.trim() && !t.keywords.length)) return "";
  const L = galleyLabels(t.language);
  const paras = t.abstract.split(/\n{2,}/).filter((p) => p.trim()).map((p) => `<p>${esc(p)}</p>`).join("");
  const kwds = t.keywords.length ? `<p class="kwds"><strong>${L.keywords}:</strong> ${esc(t.keywords.join(isRtl(t.language) ? "، " : "; "))}</p>` : "";
  return `<section class="abstract trans" lang="${esc(t.language)}" dir="${t.dir}">${t.title ? `<h2>${esc(t.title)}</h2><h3>${L.abstract}</h3>` : `<h2>${L.abstract}</h2>`}${paras}${kwds}</section>`;
}

const CSS = `
:root{--accent:#0e7490;--ink:#0f172a;--muted:#475569;--line:#e2e8f0}
*{box-sizing:border-box}
body{margin:0;font-family:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;color:var(--ink);background:#f8fafc;line-height:1.7;font-size:17px}
.page{max-width:820px;margin:0 auto;background:#fff;padding:56px 64px;min-height:100vh;box-shadow:0 0 0 1px var(--line)}
.masthead{display:flex;justify-content:space-between;gap:16px;font:600 12px/1.4 system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--accent);border-bottom:2px solid var(--accent);padding-bottom:10px;margin-bottom:28px}
.masthead span:last-child{color:var(--muted);font-weight:500;text-align:right}
.type{font:600 12px system-ui,sans-serif;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)}
h1{font-size:32px;line-height:1.25;margin:8px 0 4px}
.subtitle{font-size:20px;color:var(--muted);margin:0 0 16px}
.authors{font:500 16px/1.6 system-ui,sans-serif;margin:16px 0 4px}
.authors sup{color:var(--accent)}
.orcid{display:inline-block;width:14px;height:14px;border-radius:50%;background:#a6ce39;color:#fff;font:700 8px/14px sans-serif;text-align:center;text-decoration:none;vertical-align:middle;margin-left:3px}
.affs{font:13px/1.5 system-ui,sans-serif;color:var(--muted);margin:0 0 20px;padding:0;list-style:none}
.info{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px 20px;font:13px/1.4 system-ui,sans-serif;color:var(--muted);background:#f1f5f9;border-radius:10px;padding:14px 18px;margin:20px 0}
.info b{display:block;color:var(--ink);font-weight:600}
.abstract{border-left:3px solid var(--accent);padding:4px 0 4px 20px;margin:28px 0}
.abstract h2{margin-top:0}
.kwds{font:14px system-ui,sans-serif;color:var(--muted)}
h2{font:700 20px/1.3 system-ui,sans-serif;margin:36px 0 10px;color:var(--ink)}
h3{font:600 17px/1.3 system-ui,sans-serif;margin:26px 0 8px}
h4{font:600 15px/1.3 system-ui,sans-serif;margin:20px 0 6px;font-style:italic}
p{margin:0 0 14px;text-align:justify;hyphens:auto}
a{color:var(--accent)}
a.xref{text-decoration:none;border-bottom:1px dotted var(--accent)}
figure{margin:28px 0;page-break-inside:avoid}
figure img{max-width:100%;display:block;margin:0 auto;border-radius:4px}
figcaption{font:14px/1.5 system-ui,sans-serif;color:var(--muted);margin:10px 0}
.table-scroll{overflow-x:auto}
table{border-collapse:collapse;width:100%;font:14px/1.45 system-ui,sans-serif}
th,td{border-bottom:1px solid var(--line);padding:7px 10px;text-align:left;vertical-align:top}
th{border-bottom:2px solid var(--ink);font-weight:600}
.declarations h3{font-size:14px;margin:14px 0 2px}
.declarations p{font-size:15px}
ol.refs{font-size:14.5px;line-height:1.55;padding-left:28px}
ol.refs li{margin-bottom:8px;word-break:break-word}
ol.refs li:target{background:#ecfeff}
.disp-formula{display:flex;align-items:center;gap:16px;margin:18px 0;overflow-x:auto}
.disp-formula math{flex:1;font-size:1.1em}
.eq-label{font:14px system-ui,sans-serif;color:var(--muted)}
sup.fnref a{text-decoration:none;font:600 11px system-ui,sans-serif;padding:0 2px}
.notes ol{font-size:14px;padding-left:24px}
.notes li:target{background:#ecfeff}
.notes a.back{text-decoration:none}
.supplements ul{list-style:none;padding:0;font:14px/1.5 system-ui,sans-serif}
.supplements li{padding:10px 14px;border:1px solid var(--line);border-radius:10px;margin-bottom:8px}
.supplements li span{color:var(--muted);font-size:12px}
.supplements li p{margin:4px 0 0;font-size:13px;text-align:left}
.logo{max-height:56px;max-width:220px;display:block;margin-bottom:14px}
.crossmark{display:inline-block;margin-top:8px}
.crossmark img{height:26px}
footer{margin-top:48px;padding-top:14px;border-top:1px solid var(--line);font:12px system-ui,sans-serif;color:var(--muted)}
@media(max-width:700px){.page{padding:28px 20px}h1{font-size:25px}}
@page{size:A4;margin:20mm 18mm}
@media print{body{background:#fff;font-size:11pt}.page{box-shadow:none;padding:0;max-width:none}a{color:inherit}h2,h3{page-break-after:avoid}.abstract,.info{break-inside:avoid}}
`;

export function toHtmlGalley(article: ArticleDTO, journal: JournalDTO, asset: AssetResolver, options: ExportOptions = {}) {
  const affs = uniqueAffiliations(article);
  const authors = article.authors
    .map((a) => {
      const n = affs.indexOf(a.affiliation) + 1;
      return `${esc(authorName(a))}${n ? `<sup>${n}</sup>` : ""}${a.corresponding ? "<sup>*</sup>" : ""}${a.orcid ? `<a class="orcid" href="https://orcid.org/${esc(a.orcid)}" title="ORCID ${esc(a.orcid)}">iD</a>` : ""}`;
    })
    .join(", ");
  const corresponding = article.authors.find((a) => a.corresponding && a.email);
  const L = galleyLabels(article.language);
  const t = translationOf(article);
  const issue = [article.volume && `${L.volume} ${article.volume}`, article.issue && `${L.issue} ${article.issue}`, pageRange(article) && `${L.pages} ${pageRange(article)}`].filter(Boolean).join(" · ");
  const info: [string, string][] = [
    [L.received, article.received],
    [L.accepted, article.accepted],
    [L.published, article.published],
    ["DOI", article.doi ? `<a class="doi" dir="ltr" href="https://doi.org/${esc(article.doi)}">${esc(article.doi)}</a>` : ""],
  ];
  const lang = esc(article.language || "en");
  const kwdSep = isRtl(article.language) ? "، " : "; ";
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dirFor(article.language)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(article.title || "Untitled article")} | ${esc(journal.name)}</title>
${scholarMeta(article, journal)}
<style>${(journal.template === "classic" ? CSS + CLASSIC_OVERRIDES : CSS).replace("#0e7490", journal.accent || "#0e7490")}${options.fontFaces ?? ""}${rtlGalleyCss(article.language, t?.language, journal.template === "classic")}</style>
</head>
<body>
<article class="page">
<header>
${options.logoSrc ? `<img class="logo" src="${esc(options.logoSrc)}" alt="${esc(journal.name)}">` : ""}
<div class="masthead"><span>${esc(journal.name)}</span><span>${esc([issue, journal.issnOnline && `ISSN ${journal.issnOnline}`].filter(Boolean).join(" · "))}</span></div>
<div class="type">${esc(ARTICLE_TYPES[article.articleType] ?? "Article")}</div>
<h1>${esc(article.title || "Untitled article")}</h1>
${article.subtitle ? `<p class="subtitle">${esc(article.subtitle)}</p>` : ""}
${t?.title ? `<p class="trans-title" lang="${esc(t.language)}" dir="${t.dir}">${esc(t.title)}</p>` : ""}
${authors ? `<div class="authors">${authors}</div>` : ""}
${affs.length ? `<ul class="affs">${affs.map((a, i) => `<li><sup>${i + 1}</sup> ${esc(a)}</li>`).join("")}${corresponding ? `<li><sup>*</sup> ${L.corresponding}: <a dir="ltr" href="mailto:${esc(corresponding.email)}">${esc(corresponding.email)}</a></li>` : ""}</ul>` : ""}
${info.some(([, v]) => v) ? `<div class="info">${info.filter(([, v]) => v).map(([k, v]) => `<div><b>${k}</b>${k === "DOI" ? v : esc(v)}</div>`).join("")}</div>` : ""}
${journal.crossmark && article.doi ? `<a class="crossmark" href="https://crossmark.crossref.org/dialog?doi=${encodeURIComponent(article.doi)}" target="_blank" rel="noopener"><img src="https://crossmark-cdn.crossref.org/widget/v2.0/logos/CROSSMARK_Color_horizontal.svg" alt="Check for updates via Crossmark"></a>` : ""}
</header>
${article.abstract ? `<section class="abstract"><h2>${L.abstract}</h2>${article.abstract.split(/\n{2,}/).map((p) => `<p>${esc(p)}</p>`).join("")}${article.keywords.length ? `<p class="kwds"><strong>${L.keywords}:</strong> ${esc(article.keywords.join(kwdSep))}</p>` : ""}</section>` : ""}
${translatedAbstract(article)}
<main>
${bodyHtml(article, asset)}
</main>
${notes(article)}
${supplements(options)}
${declarations(article)}
${article.references.length ? `<section><h2>${L.references}</h2><ol class="refs">${article.references.map((r, i) => `<li id="ref-${i + 1}" dir="auto">${formatReference(r, journal.citationStyle)}</li>`).join("")}</ol></section>` : ""}
<footer>${esc(journal.name)}${journal.publisher ? ` · ${esc(journal.publisher)}` : ""}${article.license || journal.license ? ` · <a href="${esc(article.license || journal.license)}">${L.license}</a>` : ""}</footer>
</article>
</body>
</html>
`;
}
