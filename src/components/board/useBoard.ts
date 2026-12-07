"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import type { ArticleSummary } from "@/lib/dal";
import { ARTICLE_STATUSES, type ArticleStatus, type MemberRole } from "@/lib/types";
import { canMove } from "@/lib/permissions";
import { moveArticle } from "@/app/actions/workflow";
import { STAGES, dueState } from "@/components/board/stages";

export type BoardFilter = "all" | "mine" | "overdue";

export function useBoard(articles: ArticleSummary[], role: MemberRole, userId: string) {
  const [, start] = useTransition();
  const [filter, setFilter] = useState<BoardFilter>("all");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [items, applyMove] = useOptimistic(articles, (list, m: { id: string; to: ArticleStatus }) => list.map((a) => (a.id === m.id ? { ...a, status: m.to } : a)));

  const counts = useMemo(
    () => ({
      all: items.length,
      mine: items.filter((a) => a.assigneeId === userId).length,
      overdue: items.filter((a) => dueState(a.dueDate, a.status) === "overdue").length,
    }),
    [items, userId],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (a) =>
        (filter === "all" || (filter === "mine" ? a.assigneeId === userId : dueState(a.dueDate, a.status) === "overdue")) &&
        (!q || `${a.title} ${a.authors.join(" ")}`.toLowerCase().includes(q)),
    );
  }, [items, filter, query, userId]);

  function move(id: string, to: ArticleStatus) {
    const article = items.find((a) => a.id === id);
    if (!article || !canMove(role, article.status, to)) return;
    setError("");
    start(async () => {
      applyMove({ id, to });
      const result = await moveArticle(id, to);
      if (!result.ok) setError(result.error);
      else setAnnounce(`Moved “${article.title || "Untitled article"}” to ${ARTICLE_STATUSES[to]}.`);
    });
  }

  function step(id: string, dir: 1 | -1) {
    const article = items.find((a) => a.id === id);
    if (!article) return;
    let i = STAGES.findIndex((s) => s.status === article.status) + dir;
    while (i >= 0 && i < STAGES.length && !canMove(role, article.status, STAGES[i].status)) i += dir;
    if (i >= 0 && i < STAGES.length) move(id, STAGES[i].status);
  }

  const draggedFrom = dragging ? items.find((a) => a.id === dragging)?.status ?? null : null;

  return { filter, setFilter, query, setQuery, counts, visible, error, clearError: () => setError(""), move, step, dragging, setDragging, draggedFrom, announce };
}
