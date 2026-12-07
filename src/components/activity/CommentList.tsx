"use client";

import { Fragment, useTransition } from "react";
import { MessageSquare, Trash2 } from "lucide-react";
import type { CommentDTO, MemberDTO } from "@/lib/types";
import { deleteComment } from "@/app/actions/workflow";
import { relativeTime } from "@/components/ui/status";
import { Avatar } from "@/components/team/Avatar";

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function Body({ text, members }: { text: string; members: MemberDTO[] }) {
  const names = members.map((m) => m.name).sort((a, b) => b.length - a.length);
  if (!names.length) return <>{text}</>;
  const parts = text.split(new RegExp(`(@(?:${names.map(escapeRe).join("|")}))`, "g"));
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <span key={i} className="rounded bg-aqua-50 px-1 font-medium text-aqua-800">
            {p}
          </span>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

export function CommentList({ comments, members, selfId, isOwner }: { comments: CommentDTO[]; members: MemberDTO[]; selfId: string; isOwner: boolean }) {
  const [pending, start] = useTransition();
  if (!comments.length)
    return (
      <div className="flex flex-col items-center py-10 text-center">
        <span className="grid size-11 place-items-center rounded-2xl bg-aqua-50 text-aqua-700 ring-1 ring-aqua-100">
          <MessageSquare className="size-5" />
        </span>
        <p className="mt-3 text-sm font-medium text-slate-700">No comments yet</p>
        <p className="mt-1 text-xs text-slate-400">Ask a question or leave a note for the team.</p>
      </div>
    );
  return (
    <ul className="space-y-4">
      {comments.map((c) => (
        <li key={c.id} className="group flex gap-3" data-testid="comment">
          <Avatar id={c.authorId} name={c.author} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="truncate text-sm font-medium text-slate-900">{c.author}</span>
              <span className="shrink-0 text-[11px] text-slate-400">{relativeTime(c.createdAt)}</span>
              {(c.authorId === selfId || isOwner) && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => start(async () => void (await deleteComment(c.id)))}
                  aria-label="Delete comment"
                  className="ml-auto rounded p-1 text-slate-300 opacity-0 transition group-hover:opacity-100 hover:text-rose-600 focus:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
            <p className={`mt-1 rounded-2xl rounded-tl-md px-3 py-2 text-sm whitespace-pre-wrap break-words text-slate-700 ${c.mentions.includes(selfId) ? "bg-aqua-50 ring-1 ring-aqua-200" : "bg-slate-50"}`}>
              <Body text={c.body} members={members} />
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
