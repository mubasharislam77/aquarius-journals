"use client";

import { useState, type ReactNode } from "react";
import clsx from "clsx";
import { ARTICLE_STATUSES } from "@/lib/types";
import type { STAGES } from "@/components/board/stages";

type Props = { stage: (typeof STAGES)[number]; count: number; droppable: boolean; dimmed: boolean; onDrop: (id: string) => void; children: ReactNode };

export function BoardColumn({ stage, count, droppable, dimmed, onDrop, children }: Props) {
  const [over, setOver] = useState(false);
  return (
    <section
      aria-label={ARTICLE_STATUSES[stage.status]}
      data-stage={stage.status}
      onDragOver={(e) => {
        if (!droppable) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const id = e.dataTransfer.getData("text/plain");
        if (droppable && id) onDrop(id);
      }}
      className={clsx(
        "flex w-[82vw] max-w-[300px] shrink-0 snap-start flex-col rounded-2xl bg-white/70 ring-1 ring-slate-200/80 transition sm:w-[280px] xl:w-auto xl:max-w-none xl:min-w-[190px] xl:flex-1",
        over && "bg-aqua-50 ring-2 ring-aqua-400",
        droppable && !over && "ring-2 ring-aqua-200",
        dimmed && "opacity-50",
      )}
    >
      <header className={clsx("flex items-center justify-between rounded-t-2xl bg-gradient-to-b to-transparent px-3.5 pt-3 pb-2", stage.head)}>
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <span className={clsx("size-2 shrink-0 rounded-full", stage.dot)} /> <span className="truncate">{ARTICLE_STATUSES[stage.status]}</span>
          </h2>
          <p className="truncate text-[11px] text-slate-400">{stage.hint}</p>
        </div>
        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-600 ring-1 ring-slate-200">{count}</span>
      </header>
      <div className="flex min-h-28 flex-1 flex-col gap-2 p-2.5">{children}</div>
    </section>
  );
}
