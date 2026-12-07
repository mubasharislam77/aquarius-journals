"use client";

import { useRef } from "react";
import { AtSign, Loader2, Send } from "lucide-react";
import type { MemberDTO } from "@/lib/types";
import { Button } from "@/components/ui/primitives";
import { Avatar } from "@/components/team/Avatar";
import { useComposer } from "@/components/activity/useComposer";

export function CommentComposer({ articleId, members }: { articleId: string; members: MemberDTO[] }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const c = useComposer(articleId, members, ref);
  return (
    <div className="relative">
      {c.matches.length > 0 && (
        <ul role="listbox" aria-label="Mention a team member" className="absolute right-0 bottom-full left-0 z-10 mb-2 overflow-hidden rounded-xl bg-white py-1 shadow-lg ring-1 ring-slate-200">
          {c.matches.map((m, i) => (
            <li key={m.id} role="option" aria-selected={i === c.active}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  c.pick(m);
                }}
                className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm ${i === c.active ? "bg-aqua-50" : "hover:bg-slate-50"}`}
              >
                <Avatar id={m.id} name={m.name} size="xs" />
                <span className="min-w-0 flex-1 truncate font-medium text-slate-800">{m.name}</span>
                <span className="truncate text-xs text-slate-400">{m.email}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="rounded-2xl bg-white ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-aqua-500">
        <textarea
          ref={ref}
          value={c.body}
          onChange={(e) => c.track(e.target.value, e.target.selectionStart)}
          onKeyDown={c.onKeyDown}
          rows={3}
          maxLength={4000}
          placeholder="Write a comment… type @ to mention someone"
          aria-label="Comment"
          className="block w-full resize-none rounded-2xl border-0 bg-transparent px-3.5 pt-3 text-sm text-slate-800 placeholder:text-slate-400 focus:ring-0 focus:outline-none"
        />
        <div className="flex items-center justify-between gap-2 px-2.5 pb-2.5">
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
            <AtSign className="size-3" /> mention · Ctrl + Enter to send
          </span>
          <Button size="sm" onClick={c.submit} disabled={c.pending || !c.body.trim()}>
            {c.pending ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />} Send
          </Button>
        </div>
      </div>
      {c.error && <p className="mt-2 text-xs text-rose-600">{c.error}</p>}
    </div>
  );
}
