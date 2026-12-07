import { PUBLISHER_TYPES } from "@/lib/indexing/types";
import { links, noArticles, pct, type Check } from "@/lib/indexing/checks-util";

const lastYearIssues = (c: Parameters<Check>[0]) => c.ev.perIssue.sizes.filter((s) => Number(s.year) === c.ev.currentYear - 1);

export const hjrsChecks = {
  issueSize: (c, p) => {
    const min = p.min ?? 5;
    const max = p.max ?? 30;
    const sizes = lastYearIssues(c).length ? lastYearIssues(c) : c.ev.perIssue.sizes.slice(0, 4);
    if (!sizes.length) return { status: "missing", evidence: "No published issues yet.", fix: links.issues(c, "Publish your first issue") };
    const ok = sizes.filter((s) => s.n >= min && s.n <= max).length;
    return {
      status: ok === sizes.length ? "met" : ok ? "partly" : "missing",
      evidence: `${sizes.map((s) => `${s.label}: ${s.n}`).join(", ")} articles; ${min}–${max} per issue expected.`,
      fix: ok === sizes.length ? undefined : links.issues(c, `Put at least ${min} articles in each issue`),
    };
  },
  oneArticlePerAuthor: (c) => {
    if (!c.ev.perIssue.sizes.length) return { status: "unknown", evidence: "No published issues to check yet." };
    const bad = c.ev.perIssue.repeatAuthorIssues;
    return bad.length ? { status: "missing", evidence: `An author appears on more than one article in ${bad.join(", ")}.`, fix: links.issues(c, "Rebalance issue contents") } : { status: "met", evidence: `No author appears twice in any of ${c.ev.perIssue.sizes.length} published issues.` };
  },
  editorPapers: (c, p) => {
    const empty = noArticles(c);
    if (empty) return empty;
    if (!c.ev.board.total) return { status: "unknown", evidence: "Add the editorial board so papers by editors can be detected.", fix: links.profile(c, "board", "Add the editorial board") };
    const max = p.max ?? 0;
    const recent = c.ev.perIssue.recentEditorShare;
    const v = p.years === 2 && recent !== null ? recent : pct(c.ev.perIssue.editorPapers, c.ev.scopeCount);
    const scope = p.years === 2 && recent !== null ? "in the last two issues" : `across ${c.ev.scopeCount} articles`;
    return { status: v <= max ? "met" : v <= max + 10 ? "partly" : "missing", evidence: `${v}% of papers ${scope} have an editor or board member as author (matched by name); ${max ? `at most ${max}%` : "none"} allowed.`, fix: v <= max ? undefined : links.articles(c, "Review papers by board members") };
  },
  inHouse: (c, p) => {
    const max = p.max ?? 20;
    if (!c.profile.institution && !c.journal.publisher) return { status: "unknown", evidence: "Name the owning institution in the profile to measure self-institutional papers.", fix: links.profile(c, "basics", "Name the institution") };
    const empty = noArticles(c);
    if (empty) return empty;
    const v = pct(c.ev.perIssue.inHouseArticles, c.ev.scopeCount);
    return { status: v <= max ? "met" : v <= max + 10 ? "partly" : "missing", evidence: `${c.ev.perIssue.inHouseArticles} of ${c.ev.scopeCount} papers (${v}%) have an author from ${c.profile.institution || c.journal.publisher}; ${max ? `at most ${max}%` : "none"} allowed.`, fix: v <= max ? undefined : links.articles(c, "Widen the author base") };
  },
  boards: (c) => {
    const roles = c.profile.board.map((m) => m.role);
    const advisory = roles.filter((r) => /advisory/i.test(r)).length;
    const editorial = roles.length - advisory;
    const ok = editorial > 0 && advisory > 0;
    return { status: ok ? "met" : roles.length ? "partly" : "missing", evidence: `${editorial} editorial and ${advisory} advisory board members recorded.`, fix: ok ? undefined : links.profile(c, "board", "Add a separate advisory board") };
  },
  reviewers: (c, p) => {
    const n = Number(c.profile.reviewersPerArticle) || 0;
    const min = p.min ?? 2;
    if (!n) return { status: "missing", evidence: "Reviewers per article not declared.", fix: links.profile(c, "policies", "Declare reviewers per article") };
    return n >= min ? { status: "met", evidence: `${n} independent reviewer reports per article.` } : { status: "missing", evidence: `${n} reviewer per article; at least ${min} required.`, fix: links.profile(c, "policies", `Use at least ${min} reviewers`) };
  },
  submissionSystem: (c) => {
    const s = c.profile.submissionSystem;
    if (!s) return { status: "missing", evidence: "Submission system not declared.", fix: links.profile(c, "policies", "Declare the submission system") };
    return /email/i.test(s) ? { status: "partly", evidence: "Submissions handled by email; an online system such as OJS is expected.", fix: links.profile(c, "policies", "Move submissions to OJS") } : { status: "met", evidence: `Online submission and review through ${s}.` };
  },
  publisherEligible: (c) => {
    const t = c.profile.publisherType;
    if (!t) return { status: "missing", evidence: "Owner type not declared.", fix: links.profile(c, "basics", "Declare the owner type") };
    const ok = t === "university" || t === "institute" || t === "society";
    return { status: ok ? "met" : "missing", evidence: `${PUBLISHER_TYPES[t]}.${ok ? "" : " HEC registers journals owned by HEIs, research institutions or registered non-profit societies."}`, fix: ok ? undefined : links.profile(c, "basics") };
  },
} satisfies Record<string, Check>;
