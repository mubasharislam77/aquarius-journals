import "server-only";
import mongoose from "mongoose";
import { Article, Issue } from "@/lib/models";
import { isValidIssn, isValidOrcid } from "@/lib/validators";
import type { JournalDTO } from "@/lib/types";
import type { JournalProfile } from "@/lib/indexing/types";
import { detectCountry, institutionOf, normalizeCountry } from "@/lib/indexing/countries";
import { issueStats, type IssueStats } from "@/lib/indexing/evidence-issues";

export type Count = { name: string; n: number };

export type Evidence = {
  scope: "published" | "all";
  scopeCount: number;
  totalArticles: number;
  currentYear: number;
  issn: { print: string; online: string; printValid: boolean; onlineValid: boolean };
  doi: { prefix: string; withDoi: number; withPrefix: number };
  issues: { published: number; planning: number; byYear: Record<number, number>; lastPublished: string };
  articlesByYear: Record<number, number>;
  content: { abstracts: number; keywords: number; englishAbstract: number; englishTitle: number; declarations: number; ethics: number; dataAvailability: number; credit: number };
  authors: { total: number; orcid: number; withAffiliation: number; foreign: number; known: number; inHouse: number; countries: Count[]; institutions: Count[] };
  references: { total: number; withDoi: number; roman: number; articlesWithRefs: number };
  board: { total: number; foreign: number; known: number; withAffiliation: number; withOrcid: number; countries: Count[] };
  gaps: Partial<Record<Gap, string>>;
  perIssue: IssueStats;
};

export type Gap = "doi" | "abstract" | "keywords" | "declarations" | "ethics" | "credit" | "orcid" | "affiliation" | "references" | "refsDoi" | "english";

type Row = {
  _id: mongoose.Types.ObjectId;
  title: string;
  abstract: string;
  published: string;
  doi: string;
  keywords: number;
  conflicts: string;
  funding: string;
  ethics: string;
  data: string;
  authorsN: number;
  creditN: number;
  authors: { affiliation?: string; orcid?: string; given?: string; surname?: string }[];
  refs: number;
  refsDoi: number;
  refsNonRoman: number;
};

const NON_ROMAN = "[\\x{0400}-\\x{04FF}\\x{0590}-\\x{06FF}\\x{0750}-\\x{077F}\\x{0900}-\\x{097F}\\x{3040}-\\x{30FF}\\x{4E00}-\\x{9FFF}\\x{AC00}-\\x{D7AF}]";
const trimmed = (field: string) => ({ $trim: { input: { $ifNull: [field, ""] } } });

const PROJECT = {
  title: 1,
  abstract: { $substrCP: [{ $ifNull: ["$abstract", ""] }, 0, 600] },
  published: 1,
  doi: 1,
  keywords: { $size: { $ifNull: ["$keywords", []] } },
  conflicts: trimmed("$declarations.conflicts"),
  funding: trimmed("$declarations.funding"),
  ethics: trimmed("$declarations.ethics"),
  data: trimmed("$declarations.dataAvailability"),
  authorsN: { $size: { $ifNull: ["$authors", []] } },
  creditN: { $size: { $filter: { input: { $ifNull: ["$authors", []] }, cond: { $gt: [{ $size: { $ifNull: ["$$this.credit", []] } }, 0] } } } },
  "authors.affiliation": 1,
  "authors.orcid": 1,
  "authors.given": 1,
  "authors.surname": 1,
  refs: { $size: { $ifNull: ["$references", []] } },
  refsDoi: {
    $size: {
      $filter: {
        input: { $ifNull: ["$references", []] },
        cond: { $or: [{ $gt: [{ $strLenCP: { $ifNull: ["$$this.doi", ""] } }, 6] }, { $regexMatch: { input: { $ifNull: ["$$this.raw", ""] }, regex: "10\\.\\d{4,9}/" } }] },
      },
    },
  },
  refsNonRoman: {
    $size: {
      $filter: {
        input: { $ifNull: ["$references", []] },
        cond: { $regexMatch: { input: { $concat: [{ $ifNull: ["$$this.raw", ""] }, " ", { $ifNull: ["$$this.title", ""] }] }, regex: NON_ROMAN } },
      },
    },
  },
};

const ENGLISH = /\b(the|and|of|in|to|this|study|is|are|with|for|that|was|were)\b/gi;
export function looksEnglish(text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length < 3) return false;
  if (new RegExp(NON_ROMAN.replace(/\\x\{([0-9A-F]+)\}/gi, "\\u{$1}"), "u").test(text)) return false;
  return (text.match(ENGLISH)?.length ?? 0) / words.length >= 0.06;
}

export const yearOf = (value: string) => Number(value.match(/\b(19|20)\d{2}\b/)?.[0] ?? 0);

function tally(values: string[]): Count[] {
  const map = new Map<string, number>();
  for (const v of values) if (v) map.set(v, (map.get(v) ?? 0) + 1);
  return [...map].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n);
}

function inHouseMatcher(journal: JournalDTO, profile: JournalProfile) {
  const names = [profile.institution, ...profile.institutionAliases.split(/[,;\n]/), profile.institution ? "" : journal.publisher].map((s) => s.trim().toLowerCase()).filter((s) => s.length >= 3);
  return (aff: string) => names.some((n) => aff.toLowerCase().includes(n));
}

export async function computeEvidence(journal: JournalDTO, profile: JournalProfile): Promise<Evidence> {
  const journalId = new mongoose.Types.ObjectId(journal.id);
  const [statusCounts, issues] = await Promise.all([
    Article.aggregate<{ _id: string; n: number }>([{ $match: { journalId } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    Issue.find({ journalId }).select("year published status volume issue articles.articleId").sort({ published: -1, createdAt: -1 }).lean(),
  ]);
  const totalArticles = statusCounts.reduce((n, s) => n + s.n, 0);
  const publishedCount = statusCounts.find((s) => s._id === "published")?.n ?? 0;
  const scope = publishedCount > 0 ? "published" : "all";
  const rows = await Article.aggregate<Row>([{ $match: scope === "published" ? { journalId, status: "published" } : { journalId } }, { $sort: { updatedAt: -1 } }, { $limit: 3000 }, { $project: PROJECT }]);

  const issueYear = new Map<string, number>();
  const issuesByYear: Record<number, number> = {};
  let lastPublished = "";
  for (const issue of issues) {
    const year = yearOf(issue.year) || yearOf(issue.published);
    if (issue.status === "published") {
      if (year) issuesByYear[year] = (issuesByYear[year] ?? 0) + 1;
      if (issue.published > lastPublished) lastPublished = issue.published;
    }
    for (const a of issue.articles) if (year) issueYear.set(a.articleId.toString(), year);
  }

  const articlesByYear: Record<number, number> = {};
  const content = { abstracts: 0, keywords: 0, englishAbstract: 0, englishTitle: 0, declarations: 0, ethics: 0, dataAvailability: 0, credit: 0 };
  const doi = { prefix: journal.doiPrefix, withDoi: 0, withPrefix: 0 };
  const references = { total: 0, withDoi: 0, roman: 0, articlesWithRefs: 0 };
  const affiliations: string[] = [];
  let authorTotal = 0;
  let orcid = 0;
  const gaps: Partial<Record<Gap, string>> = {};
  const gap = (key: Gap, id: mongoose.Types.ObjectId) => {
    gaps[key] ??= id.toString();
  };
  for (const r of rows) {
    const year = yearOf(r.published ?? "") || issueYear.get(r._id.toString()) || 0;
    if (year) articlesByYear[year] = (articlesByYear[year] ?? 0) + 1;
    const abstract = (r.abstract ?? "").trim();
    if (abstract.split(/\s+/).length >= 30) content.abstracts++;
    else gap("abstract", r._id);
    if (r.keywords >= 3) content.keywords++;
    else gap("keywords", r._id);
    if (looksEnglish(abstract)) content.englishAbstract++;
    else gap("english", r._id);
    if (looksEnglish(r.title ?? "") || /^[\x20-\x7E‐-’]+$/.test((r.title ?? "").trim())) content.englishTitle++;
    if (r.conflicts && r.funding) content.declarations++;
    else gap("declarations", r._id);
    if (r.ethics) content.ethics++;
    else gap("ethics", r._id);
    if (r.data) content.dataAvailability++;
    if (r.authorsN > 0 && r.creditN === r.authorsN) content.credit++;
    else gap("credit", r._id);
    if (!(r.doi ?? "").trim()) gap("doi", r._id);
    if (r.refs === 0) gap("references", r._id);
    else if (r.refsDoi < r.refs / 2) gap("refsDoi", r._id);
    if ((r.doi ?? "").trim()) {
      doi.withDoi++;
      if (doi.prefix && r.doi.trim().toLowerCase().startsWith(doi.prefix.toLowerCase() + "/")) doi.withPrefix++;
    }
    references.total += r.refs;
    references.withDoi += r.refsDoi;
    references.roman += r.refs - r.refsNonRoman;
    if (r.refs > 0) references.articlesWithRefs++;
    for (const a of r.authors ?? []) {
      authorTotal++;
      if (isValidOrcid((a.orcid ?? "").replace(/^https?:\/\/orcid\.org\//, ""))) orcid++;
      else gap("orcid", r._id);
      if (!(a.affiliation ?? "").trim()) gap("affiliation", r._id);
      affiliations.push((a.affiliation ?? "").trim());
    }
  }

  const home = normalizeCountry(profile.country || "Pakistan");
  const isInHouse = inHouseMatcher(journal, profile);
  const countries = affiliations.map(detectCountry);
  const known = countries.filter(Boolean);
  const board = profile.board.filter((m) => m.name.trim());
  const boardCountries = board.map((m) => normalizeCountry(m.country) || detectCountry(m.affiliation));
  const boardKnown = boardCountries.filter(Boolean);

  return {
    scope,
    scopeCount: rows.length,
    totalArticles,
    currentYear: new Date().getFullYear(),
    issn: { print: journal.issnPrint, online: journal.issnOnline, printValid: isValidIssn(journal.issnPrint), onlineValid: isValidIssn(journal.issnOnline) },
    doi,
    issues: { published: issues.filter((i) => i.status === "published").length, planning: issues.filter((i) => i.status !== "published").length, byYear: issuesByYear, lastPublished },
    articlesByYear,
    content,
    authors: {
      total: authorTotal,
      orcid,
      withAffiliation: affiliations.filter(Boolean).length,
      foreign: known.filter((c) => c !== home).length,
      known: known.length,
      inHouse: affiliations.filter((a) => a && isInHouse(a)).length,
      countries: tally(known),
      institutions: tally(affiliations.map(institutionOf)).slice(0, 8),
    },
    references,
    board: {
      total: board.length,
      foreign: boardKnown.filter((c) => c !== home).length,
      known: boardKnown.length,
      withAffiliation: board.filter((m) => m.affiliation.trim()).length,
      withOrcid: board.filter((m) => isValidOrcid(m.orcid.replace(/^https?:\/\/orcid\.org\//, ""))).length,
      countries: tally(boardKnown),
    },
    gaps,
    perIssue: issueStats(issues, rows, board.map((m) => m.name), isInHouse),
  };
}
