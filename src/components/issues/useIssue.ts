"use client";

import { useCallback, useMemo, useState } from "react";
import { saveIssue } from "@/app/actions/issues";
import type { IssueDTO } from "@/lib/types";
import type { ArticleSummary } from "@/lib/dal";
import { estimatePages, placements } from "@/lib/issues";
import { useAutosave } from "@/components/article/autosave";

export type IssueDraft = Omit<IssueDTO, "id" | "journalId" | "status" | "updatedAt">;

export function useIssue(issue: IssueDTO, articles: ArticleSummary[]) {
  const [draft, setDraft] = useState<IssueDraft>(() => ({
    title: issue.title,
    volume: issue.volume,
    issue: issue.issue,
    year: issue.year,
    published: issue.published,
    startPage: issue.startPage,
    numbering: issue.numbering,
    elocationPrefix: issue.elocationPrefix,
    articles: issue.articles,
  }));
  const save = useCallback((d: IssueDraft) => saveIssue(issue.id, d), [issue.id]);
  const autosave = useAutosave(draft, save, 700);
  const byId = useMemo(() => new Map(articles.map((a) => [a.id, a])), [articles]);
  const placed = useMemo(() => placements(draft), [draft]);

  const set = <K extends keyof IssueDraft>(key: K, value: IssueDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const add = (id: string) => {
    const a = byId.get(id);
    if (!a || draft.articles.some((x) => x.articleId === id)) return;
    set("articles", [...draft.articles, { articleId: id, pages: estimatePages(a.words, a.references) }]);
  };
  const addImported = (id: string, pages: number) => setDraft((d) => (d.articles.some((x) => x.articleId === id) ? d : { ...d, articles: [...d.articles, { articleId: id, pages }] }));
  const remove = (id: string) => set("articles", draft.articles.filter((a) => a.articleId !== id));
  const setPages = (id: string, pages: number) => set("articles", draft.articles.map((a) => (a.articleId === id ? { ...a, pages: Math.max(1, Math.min(2000, pages || 1)) } : a)));
  const move = (from: number, to: number) => {
    if (to < 0 || to >= draft.articles.length || from === to) return;
    const next = [...draft.articles];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    set("articles", next);
  };
  const reestimate = () => set("articles", draft.articles.map((a) => {
    const s = byId.get(a.articleId);
    return s ? { ...a, pages: estimatePages(s.words, s.references) } : a;
  }));
  return { draft, set, add, addImported, remove, setPages, move, reestimate, placed, byId, autosave };
}
