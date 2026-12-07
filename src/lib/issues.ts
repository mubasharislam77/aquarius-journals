import type { IssueDTO } from "@/lib/types";

export function estimatePages(words: number, references: number) {
  return Math.max(1, Math.ceil(words / 480 + references / 28 + 0.6));
}

export type Placement = { articleId: string; pages: number; fpage: string; lpage: string; elocationId: string };

export function placements(issue: Pick<IssueDTO, "articles" | "startPage" | "numbering" | "elocationPrefix">): Placement[] {
  let page = Math.max(1, issue.startPage || 1);
  return issue.articles.map((a, i) => {
    if (issue.numbering === "elocation") {
      return { ...a, fpage: "", lpage: "", elocationId: `${issue.elocationPrefix || "e"}${String(i + 1).padStart(3, "0")}` };
    }
    const first = page;
    const last = page + Math.max(1, a.pages) - 1;
    page = last + 1;
    return { ...a, fpage: String(first), lpage: String(last), elocationId: "" };
  });
}

export function issueLabel(i: Pick<IssueDTO, "volume" | "issue" | "year" | "title">) {
  const parts = [i.volume && `Vol. ${i.volume}`, i.issue && `No. ${i.issue}`, i.year && `(${i.year})`].filter(Boolean).join(" ");
  return parts || i.title || "Untitled issue";
}
