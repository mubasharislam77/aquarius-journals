"use client";

import { useMemo } from "react";
import clsx from "clsx";
import { AlertTriangle, Inbox, LayoutGrid, Search, UserRound, X } from "lucide-react";
import type { ArticleSummary } from "@/lib/dal";
import type { MemberDTO, MemberRole } from "@/lib/types";
import { canMove } from "@/lib/permissions";
import { inputClass } from "@/components/ui/primitives";
import { BoardCard } from "@/components/board/BoardCard";
import { BoardColumn } from "@/components/board/BoardColumn";
import { STAGES } from "@/components/board/stages";
import { useBoard, type BoardFilter } from "@/components/board/useBoard";

type Props = { articles: ArticleSummary[]; members: MemberDTO[]; role: MemberRole; userId: string };

const FILTERS: { key: BoardFilter; label: string; icon: typeof LayoutGrid }[] = [
  { key: "all", label: "All", icon: LayoutGrid },
  { key: "mine", label: "Mine", icon: UserRound },
  { key: "overdue", label: "Overdue", icon: AlertTriangle },
];

export function Board({ articles, members, role, userId }: Props) {
  const b = useBoard(articles, role, userId);
  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Filter articles">
          {FILTERS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={b.filter === key}
              onClick={() => b.setFilter(key)}
              className={clsx("inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium whitespace-nowrap transition", b.filter === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800")}
            >
              <Icon className={clsx("size-3.5", key === "overdue" && b.counts.overdue > 0 && "text-rose-500")} /> {label}
              <span className="text-slate-400 tabular-nums">{b.counts[key]}</span>
            </button>
          ))}
        </div>
        <label className="relative min-w-0 flex-1 basis-56 sm:max-w-xs">
          <span className="sr-only">Search the board</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input value={b.query} onChange={(e) => b.setQuery(e.target.value)} placeholder="Search titles or authors" className={`${inputClass} h-9 py-1.5 pl-9`} />
        </label>
        <p className="hidden text-xs text-slate-400 lg:block">Drag cards between stages, or focus a card and press Alt + ←/→.</p>
      </div>
      {b.error && (
        <div role="alert" className="mt-4 flex items-start justify-between gap-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200">
          {b.error}
          <button type="button" onClick={b.clearError} aria-label="Dismiss" className="shrink-0">
            <X className="size-4" />
          </button>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {b.announce}
      </p>
      <div className="-mx-4 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 xl:snap-none" data-testid="board-scroller">
        {STAGES.map((stage) => {
          const items = b.visible.filter((a) => a.status === stage.status);
          const droppable = !!b.draggedFrom && canMove(role, b.draggedFrom, stage.status);
          return (
            <BoardColumn key={stage.status} stage={stage} count={items.length} droppable={droppable} dimmed={!!b.draggedFrom && !droppable && b.draggedFrom !== stage.status} onDrop={(id) => b.move(id, stage.status)}>
              {items.map((a) => (
                <BoardCard
                  key={a.id}
                  article={a}
                  members={byId}
                  memberList={members}
                  role={role}
                  dragging={b.dragging === a.id}
                  onDragStart={() => b.setDragging(a.id)}
                  onDragEnd={() => b.setDragging(null)}
                  onMove={(to) => b.move(a.id, to)}
                  onStep={(dir) => b.step(a.id, dir)}
                />
              ))}
              {!items.length && (
                <div className="grid flex-1 place-items-center rounded-xl border border-dashed border-slate-200 py-6 text-xs text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Inbox className="size-3.5" /> {b.filter === "all" && !b.query ? "Nothing here" : "No matches"}
                  </span>
                </div>
              )}
            </BoardColumn>
          );
        })}
      </div>
    </div>
  );
}
