"use client";

import { useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AlertTriangle, CalendarClock, GripVertical, SlidersHorizontal } from "lucide-react";
import type { ArticleSummary } from "@/lib/dal";
import { ARTICLE_STATUSES, ARTICLE_TYPES, type ArticleStatus, type MemberDTO, type MemberRole } from "@/lib/types";
import { can, canMove } from "@/lib/permissions";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { Avatar } from "@/components/team/Avatar";
import { AssignFields } from "@/components/board/AssignFields";
import { STAGES, dueState, formatDue } from "@/components/board/stages";

type Props = {
  article: ArticleSummary;
  members: Map<string, MemberDTO>;
  memberList: MemberDTO[];
  role: MemberRole;
  dragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onMove: (to: ArticleStatus) => void;
  onStep: (dir: 1 | -1) => void;
};

const DUE_STYLE = {
  overdue: "bg-rose-50 text-rose-700 ring-rose-200",
  soon: "bg-amber-50 text-amber-800 ring-amber-200",
  later: "bg-slate-50 text-slate-600 ring-slate-200",
};

export function BoardCard({ article: a, members, memberList, role, dragging, onDragStart, onDragEnd, onMove, onStep }: Props) {
  const [open, setOpen] = useState(false);
  const movable = can(role, "article.move") && STAGES.some((s) => canMove(role, a.status, s.status));
  const assignee = a.assigneeId ? members.get(a.assigneeId) : undefined;
  const due = dueState(a.dueDate, a.status);
  return (
    <article
      draggable={movable}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", a.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      tabIndex={movable ? 0 : -1}
      onKeyDown={(e) => {
        if (!movable || !e.altKey || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
        e.preventDefault();
        onStep(e.key === "ArrowRight" ? 1 : -1);
      }}
      aria-label={`${a.title || "Untitled article"}, ${ARTICLE_STATUSES[a.status]}${movable ? ". Press Alt and an arrow key to move between stages." : ""}`}
      data-testid="board-card"
      className={clsx(
        "group rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200/80 transition outline-none focus-visible:ring-2 focus-visible:ring-aqua-500",
        movable && "cursor-grab active:cursor-grabbing",
        dragging && "scale-[0.98] opacity-40",
        due === "overdue" && "ring-rose-200",
      )}
    >
      <div className="flex items-start gap-2.5">
        <ProgressRing value={a.progress} size={34} stroke={3.5} />
        <div className="min-w-0 flex-1">
          <Link href={`/articles/${a.id}/details`} draggable={false} className="line-clamp-2 text-[13px] leading-snug font-medium text-slate-800 hover:text-aqua-700">
            {a.title || "Untitled article"}
          </Link>
          <p className="mt-0.5 truncate text-[11px] text-slate-400">{a.authors.length ? a.authors.slice(0, 2).join(", ") + (a.authors.length > 2 ? " et al." : "") : ARTICLE_TYPES[a.articleType]}</p>
        </div>
        {movable && <GripVertical className="mt-0.5 hidden size-4 shrink-0 text-slate-300 group-hover:text-slate-400 sm:block" aria-hidden />}
      </div>
      <div className="mt-3 flex items-center gap-2">
        {assignee ? <Avatar id={assignee.id} name={assignee.name} size="xs" title={`Assigned to ${assignee.name}`} /> : <span className="grid size-6 place-items-center rounded-full border border-dashed border-slate-300 text-[9px] text-slate-400" title="Unassigned">?</span>}
        {due !== "none" && a.dueDate && (
          <span title={due === "overdue" ? "Overdue" : "Due date"} data-due={due} className={clsx("inline-flex min-w-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ring-1", DUE_STYLE[due])}>
            {due === "overdue" ? <AlertTriangle className="size-3" /> : <CalendarClock className="size-3" />}
            {due === "overdue" && <span className="hidden 2xl:inline">Overdue · </span>}
            {formatDue(a.dueDate)}
          </span>
        )}
        {(can(role, "article.assign") || movable) && (
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Edit assignment and stage" className="ml-auto rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <SlidersHorizontal className="size-3.5" />
          </button>
        )}
      </div>
      {open && (
        <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
          {can(role, "article.assign") && <AssignFields articleId={a.id} members={memberList} assigneeId={a.assigneeId} dueDate={a.dueDate} stacked />}
          {movable && (
            <label className="block">
              <span className="sr-only">Move to stage</span>
              <select
                value={a.status}
                onChange={(e) => onMove(e.target.value as ArticleStatus)}
                className="h-8 w-full rounded-lg border-0 bg-slate-50 px-2.5 text-[13px] text-slate-700 ring-1 ring-slate-200 focus:ring-2 focus:ring-aqua-500"
              >
                {STAGES.map((s) => (
                  <option key={s.status} value={s.status} disabled={s.status !== a.status && !canMove(role, a.status, s.status)}>
                    {s.status === a.status ? `In ${ARTICLE_STATUSES[s.status]}` : `Move to ${ARTICLE_STATUSES[s.status]}`}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}
    </article>
  );
}
