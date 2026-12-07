import { FREQUENCIES } from "@/lib/indexing/types";
import { byShare, links, noArticles, pct, scopeLabel, type Check, type Ctx } from "@/lib/indexing/checks-util";
import type { Assessment } from "@/lib/indexing/types";

function share(c: Ctx, n: number, target: number, what: string, fix: Assessment["fix"]): Assessment {
  const empty = noArticles(c);
  if (empty) return empty;
  const v = pct(n, c.ev.scopeCount);
  return byShare(v, target, `${n} of ${scopeLabel(c)} (${v}%) ${what}.`, fix);
}

const firstYear = (c: Ctx) => {
  const years = [...Object.keys(c.ev.issues.byYear), ...Object.keys(c.ev.articlesByYear)].map(Number).filter(Boolean);
  const launch = Number(c.profile.launchYear) || 0;
  return Math.min(...[launch, ...years].filter(Boolean), Infinity);
};

export const outputChecks = {
  age: (c, p) => {
    const years = p.years ?? 2;
    const first = firstYear(c);
    if (!Number.isFinite(first) && p.min && c.ev.scopeCount >= p.min) return { status: "met", evidence: `${c.ev.scopeCount} articles published.` };
    if (!Number.isFinite(first)) return { status: "unknown", evidence: "Launch year not recorded and no dated issues yet.", fix: links.profile(c, "basics", "Record the launch year") };
    const age = c.ev.currentYear - first;
    if (p.min && c.ev.scopeCount >= p.min) return { status: "met", evidence: `${c.ev.scopeCount} articles published (publishing since ${first}).` };
    return { status: age >= years ? "met" : age >= years / 2 ? "partly" : "missing", evidence: `Publishing since ${first} (${age} ${age === 1 ? "year" : "years"}); ${years} years of output expected.`, fix: age >= years ? undefined : links.issues(c, "Keep publishing on schedule") };
  },
  regularity: (c, p) => {
    const f = c.profile.frequency;
    if (!f) return { status: "missing", evidence: "Publication frequency not declared.", fix: links.profile(c, "basics", "Declare the publication frequency") };
    const perYear = FREQUENCIES[f].perYear;
    const span = p.years ?? 2;
    const years = Array.from({ length: span }, (_, i) => c.ev.currentYear - 1 - i);
    if (!perYear) {
      const out = years.map((y) => c.ev.articlesByYear[y] ?? 0);
      const ok = out.every((n) => n > 0);
      return { status: ok ? "met" : out.some((n) => n > 0) ? "partly" : "missing", evidence: `Continuous publication: ${years.map((y, i) => `${y}: ${out[i]} articles`).join(", ")}.`, fix: ok ? undefined : links.articles(c) };
    }
    const done = years.map((y) => c.ev.issues.byYear[y] ?? 0);
    const onTime = done.filter((n) => n >= perYear).length;
    const total = done.reduce((a, b) => a + b, 0);
    return {
      status: onTime === span ? "met" : total > 0 ? "partly" : c.ev.issues.published ? "partly" : "missing",
      evidence: `Declared ${FREQUENCIES[f].label.toLowerCase()}. Published issues: ${years.map((y, i) => `${y}: ${done[i]}/${perYear}`).join(", ")}.`,
      fix: onTime === span ? undefined : links.issues(c, "Publish issues on schedule"),
    };
  },
  articleOutput: (c, p) => {
    const min = p.min ?? 5;
    const last = c.ev.currentYear - 1;
    const recent = Math.max(c.ev.articlesByYear[last] ?? 0, c.ev.articlesByYear[c.ev.currentYear] ?? 0);
    if (!c.ev.scopeCount) return noArticles(c)!;
    return { status: recent >= min ? "met" : recent > 0 ? "partly" : "missing", evidence: `${c.ev.articlesByYear[last] ?? 0} articles dated ${last}, ${c.ev.articlesByYear[c.ev.currentYear] ?? 0} so far in ${c.ev.currentYear}; at least ${min} a year expected.`, fix: recent >= min ? undefined : links.articles(c, "Publish more articles") };
  },
  doi: (c, p) => {
    if (!c.ev.doi.prefix) return { status: "missing", evidence: "No DOI prefix recorded (join Crossref through your institution or a sponsor).", fix: links.settings(c, "Add the DOI prefix") };
    return share(c, c.ev.doi.withDoi, p.min ?? 90, `carry a DOI (${c.ev.doi.withPrefix} under ${c.ev.doi.prefix})`, links.gap(c, "doi", "details", "Add DOIs to articles"));
  },
  abstracts: (c, p) => share(c, Math.min(c.ev.content.abstracts, c.ev.content.keywords), p.min ?? 95, "have a full abstract and at least 3 keywords", links.gap(c, c.ev.content.abstracts <= c.ev.content.keywords ? "abstract" : "keywords", "details", "Complete abstracts and keywords")),
  englishAbstract: (c, p) => share(c, c.ev.content.englishAbstract, p.min ?? 100, "have an English abstract", links.gap(c, "english", "details", "Add English abstracts")),
  englishTitle: (c, p) => share(c, c.ev.content.englishTitle, p.min ?? 100, "have an English title", links.articles(c)),
  declarations: (c, p) => share(c, c.ev.content.declarations, p.min ?? 90, "state conflicts of interest and funding", links.gap(c, "declarations", "declarations", "Add declarations")),
  ethicsStatements: (c, p) => share(c, c.ev.content.ethics, p.min ?? 50, "include an ethics statement", links.gap(c, "ethics", "declarations", "Add ethics statements")),
  credit: (c, p) => share(c, c.ev.content.credit, p.min ?? 80, "credit every author with CRediT roles", links.gap(c, "credit", "authors", "Add CRediT roles")),
  orcid: (c, p) => {
    const a = c.ev.authors;
    if (!a.total) return noArticles(c) ?? { status: "missing", evidence: "No authors recorded.", fix: links.articles(c) };
    const v = pct(a.orcid, a.total);
    return byShare(v, p.min ?? 60, `${a.orcid} of ${a.total} authors (${v}%) have a valid ORCID iD.`, links.gap(c, "orcid", "authors", "Add author ORCID iDs"));
  },
  affiliations: (c, p) => {
    const a = c.ev.authors;
    if (!a.total) return noArticles(c) ?? { status: "missing", evidence: "No authors recorded.", fix: links.articles(c) };
    const v = pct(a.withAffiliation, a.total);
    return byShare(v, p.min ?? 95, `${a.withAffiliation} of ${a.total} authors (${v}%) have an affiliation; ${a.institutions.length >= 8 ? "8+" : a.institutions.length} institutions.`, links.gap(c, "affiliation", "authors", "Add author affiliations"));
  },
  authorDiversity: (c, p) => {
    const a = c.ev.authors;
    if (!a.known) return noArticles(c) ?? { status: "unknown", evidence: "No author countries could be read from affiliations.", fix: links.gap(c, "affiliation", "authors", "Add countries to affiliations") };
    const v = pct(a.foreign, a.known);
    return byShare(v, p.min ?? 20, `${a.foreign} of ${a.known} authors with a known country (${v}%) are based abroad; ${a.countries.length} ${a.countries.length === 1 ? "country" : "countries"}.`, links.articles(c, "Invite international submissions"));
  },
  references: (c, p) => {
    const r = c.ev.references;
    if (!c.ev.scopeCount) return noArticles(c)!;
    const v = pct(r.articlesWithRefs, c.ev.scopeCount);
    return byShare(v, p.min ?? 95, `${r.articlesWithRefs} of ${scopeLabel(c)} (${v}%) have structured references (${r.total} in total).`, links.gap(c, "references", "references", "Add references"));
  },
  refsDoi: (c, p) => {
    const r = c.ev.references;
    if (!r.total) return noArticles(c) ?? { status: "missing", evidence: "No references recorded.", fix: links.gap(c, "references", "references", "Add references") };
    const v = pct(r.withDoi, r.total);
    return byShare(v, p.min ?? 50, `${r.withDoi} of ${r.total} references (${v}%) carry a DOI.`, links.gap(c, "refsDoi", "references", "Look up reference DOIs"));
  },
  romanRefs: (c, p) => {
    const r = c.ev.references;
    if (!r.total) return noArticles(c) ?? { status: "missing", evidence: "No references recorded." };
    const v = pct(r.roman, r.total);
    return byShare(v, p.min ?? 100, `${r.roman} of ${r.total} references (${v}%) are in Roman script.`, links.gap(c, "references", "references", "Transliterate references"));
  },
} satisfies Record<string, Check>;
