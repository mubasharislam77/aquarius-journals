"use client";

import { useRef, useState } from "react";
import clsx from "clsx";
import { AlertTriangle, CalendarClock, MessageSquare, X } from "lucide-react";
import type { ActivityDTO, ArticleStatus, CommentDTO, MemberDTO, MemberRole } from "@/lib/types";
import { can } from "@/lib/permissions";
import { Avatar } from "@/components/team/Avatar";
import { AssignFields } from "@/components/board/AssignFields";
import { dueState, formatDue } from "@/components/board/stages";
import { ActivityList } from "@/components/activity/ActivityList";
import { CommentList } from "@/components/activity/CommentList";
import { CommentComposer } from "@/components/activity/CommentComposer";
import { useSlideOver } from "@/components/activity/useSlideOver";

type Props = {
  articleId: string;
  status: ArticleStatus;
  assigneeId: string | null;
  dueDate: string | null;
  role: MemberRole;
  selfId: string;
  members: MemberDTO[];
  comments: CommentDTO[];
  activity: ActivityDTO[];
};

export function DiscussionPanel(p: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const s = useSlideOver(panel);
  const [tab, setTab] = useState<"comments" | "activity">("comments");
  const assignee = p.members.find((m) => m.id === p.assigneeId);
  const due = dueState(p.dueDate, p.status);
  const mentioned = p.comments.filter((c) => c.mentions.includes(p.selfId)).length;
  return (
    <>
      <div className="flex shrink-0 items-center gap-1.5">
        {assignee && <Avatar id={assignee.id} name={assignee.name} size="xs" title={`Assigned to ${assignee.name}`} className="hidden sm:inline-grid" />}
        {p.dueDate && due !== "none" && (
          <span className={clsx("hidden items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 md:inline-flex", due === "overdue" ? "bg-rose-50 text-rose-700 ring-rose-200" : due === "soon" ? "bg-amber-50 text-amber-800 ring-amber-200" : "bg-slate-50 text-slate-600 ring-slate-200")}>
            {due === "overdue" ? <AlertTriangle className="size-3" /> : <CalendarClock className="size-3" />} {formatDue(p.dueDate)}
          </span>
        )}
        <button
          type="button"
          onClick={s.show}
          aria-label="Open team discussion"
          data-testid="discussion-button"
          className="relative inline-flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 text-[13px] font-medium text-slate-800 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
        >
          <MessageSquare className="size-3.5" /> <span className="hidden sm:inline">Discussion</span>
          {p.comments.length > 0 && <span className="rounded-full bg-slate-100 px-1.5 text-[10px] font-semibold tabular-nums text-slate-600">{p.comments.length}</span>}
          {mentioned > 0 && <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-rose-500 ring-2 ring-white" aria-label="You were mentioned" />}
        </button>
      </div>
      {s.open && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Team discussion">
          <button type="button" aria-label="Close" onClick={s.hide} className="absolute inset-0 bg-navy-950/40 backdrop-blur-[2px]" />
          <div ref={panel} tabIndex={-1} className="aq-fade-up relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl outline-none">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5">
              <h2 className="text-base font-semibold text-slate-900">Team & discussion</h2>
              <button type="button" onClick={s.hide} aria-label="Close panel" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
                <X className="size-4" />
              </button>
            </div>
            <div className="border-b border-slate-100 px-4 py-3.5 sm:px-5">
              <p className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Assignment</p>
              {can(p.role, "article.assign") ? (
                <AssignFields articleId={p.articleId} members={p.members} assigneeId={p.assigneeId} dueDate={p.dueDate} />
              ) : (
                <p className="text-sm text-slate-600">
                  {assignee ? `Assigned to ${assignee.name}` : "Unassigned"}
                  {p.dueDate ? ` · due ${formatDue(p.dueDate)}` : ""}
                </p>
              )}
            </div>
            <div className="flex gap-1 px-4 pt-3 sm:px-5" role="tablist">
              {(["comments", "activity"] as const).map((t) => (
                <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={clsx("rounded-lg px-3 py-1.5 text-[13px] font-medium capitalize", tab === t ? "bg-slate-100 text-slate-900" : "text-slate-500 hover:text-slate-800")}>
                  {t} <span className="text-slate-400">{t === "comments" ? p.comments.length : p.activity.length}</span>
                </button>
              ))}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
              {tab === "comments" ? <CommentList comments={p.comments} members={p.members} selfId={p.selfId} isOwner={p.role === "owner"} /> : <ActivityList items={p.activity} empty="No activity recorded yet." />}
            </div>
            {tab === "comments" && can(p.role, "comment.write") && (
              <div className="border-t border-slate-100 p-3 sm:p-4">
                <CommentComposer articleId={p.articleId} members={p.members} />
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
