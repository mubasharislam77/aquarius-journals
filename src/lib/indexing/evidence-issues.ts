import "server-only";

type IssueDoc = { _id: unknown; volume?: string; issue?: string; year?: string; published?: string; status?: string; articles: { articleId: { toString(): string } }[] };
type ArticleRow = { _id: { toString(): string }; authors: { affiliation?: string; given?: string; surname?: string }[] };

export type IssueSize = { label: string; year: string; n: number };

export type IssueStats = {
  sizes: IssueSize[];
  repeatAuthorIssues: string[];
  editorPapers: number;
  inHouseArticles: number;
  articlesSeen: number;
  recentEditorShare: number | null;
};

const nameKey = (given = "", surname = "") => `${given} ${surname}`.toLowerCase().replace(/[^a-z\s]/g, "").replace(/\s+/g, " ").trim();
const titleless = (name: string) => name.toLowerCase().replace(/\b(prof|dr|mr|mrs|ms|engr)\.?\s+/g, "");

export function issueStats(issues: IssueDoc[], rows: ArticleRow[], boardNames: string[], isInHouse: (aff: string) => boolean): IssueStats {
  const byId = new Map(rows.map((r) => [r._id.toString(), r]));
  const board = new Set(boardNames.map((n) => nameKey("", titleless(n))).filter((n) => n.includes(" ")));
  const byEditor = (r: ArticleRow) => r.authors.some((a) => board.has(nameKey(a.given, a.surname)));
  const published = issues.filter((i) => i.status === "published");
  const sizes = published.map((i) => ({ label: `Vol. ${i.volume || "?"} No. ${i.issue || "?"}`, year: i.year || (i.published ?? "").slice(0, 4), n: i.articles.length }));
  const repeatAuthorIssues: string[] = [];
  for (const [k, issue] of published.entries()) {
    const seen = new Set<string>();
    let repeat = false;
    for (const a of issue.articles) {
      const names = new Set((byId.get(a.articleId.toString())?.authors ?? []).map((p) => nameKey(p.given, p.surname)).filter(Boolean));
      for (const n of names) {
        if (seen.has(n)) repeat = true;
        seen.add(n);
      }
    }
    if (repeat) repeatAuthorIssues.push(sizes[k].label);
  }
  const recent = published.slice(0, 2).flatMap((i) => i.articles.map((a) => byId.get(a.articleId.toString()))).filter((r): r is ArticleRow => !!r);
  return {
    sizes,
    repeatAuthorIssues,
    editorPapers: board.size ? rows.filter(byEditor).length : 0,
    inHouseArticles: rows.filter((r) => r.authors.some((a) => a.affiliation && isInHouse(a.affiliation))).length,
    articlesSeen: rows.length,
    recentEditorShare: board.size && recent.length ? Math.round((recent.filter(byEditor).length / recent.length) * 100) : null,
  };
}
