"use client";

import clsx from "clsx";
import { CalendarClock, Loader2, UserRound } from "lucide-react";
import type { MemberDTO } from "@/lib/types";
import { useAssignment } from "@/components/board/useAssignment";

const control = "h-8 w-full min-w-0 rounded-lg border-0 bg-white pl-8 pr-2 text-[13px] text-slate-700 shadow-sm ring-1 ring-slate-200 focus:ring-2 focus:ring-aqua-500 disabled:opacity-60";

type Props = { articleId: string; members: MemberDTO[]; assigneeId: string | null; dueDate: string | null; className?: string; stacked?: boolean };

export function AssignFields({ articleId, members, assigneeId, dueDate, className, stacked }: Props) {
  const s = useAssignment(articleId, assigneeId, dueDate);
  const people = members.filter((m) => m.role !== "viewer");
  return (
    <div className={clsx("space-y-2", className)}>
      <div className={clsx("grid gap-2", !stacked && "sm:grid-cols-2")}>
        <label className="relative block min-w-0">
          <span className="sr-only">Assignee</span>
          <UserRound className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400" />
          <select value={s.assignee} onChange={(e) => s.assign(e.target.value)} disabled={s.pending} className={control}>
            <option value="">Unassigned</option>
            {people.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <label className="relative block min-w-0">
          <span className="sr-only">Due date</span>
          <CalendarClock className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400" />
          <input type="date" value={s.due} onChange={(e) => s.setDue(e.target.value)} disabled={s.pending} className={control} />
        </label>
      </div>
      {(s.pending || s.error) && (
        <p className={clsx("flex items-center gap-1.5 text-[11px]", s.error ? "text-rose-600" : "text-slate-400")}>
          {s.pending && <Loader2 className="size-3 animate-spin" />} {s.error || "Saving…"}
        </p>
      )}
    </div>
  );
}
