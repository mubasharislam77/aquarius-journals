"use client";

import { Loader2, LogOut, Trash2, Users } from "lucide-react";
import { MEMBER_ROLES, type MemberDTO, type MemberRole } from "@/lib/types";
import { Button, Card } from "@/components/ui/primitives";
import { Avatar, RoleChip } from "@/components/team/Avatar";
import { useMemberActions } from "@/components/team/useMemberActions";

type Props = { journalId: string; selfId: string; members: MemberDTO[]; manage: boolean };

export function MemberList({ journalId, selfId, members, manage }: Props) {
  const m = useMemberActions(journalId, selfId);
  const owners = members.filter((x) => x.role === "owner").length;
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Users className="size-4 text-aqua-600" /> Members
        </h2>
        <div className="flex -space-x-2">
          {members.slice(0, 6).map((x) => (
            <Avatar key={x.id} id={x.id} name={x.name} size="xs" />
          ))}
          {members.length > 6 && <span className="grid size-6 place-items-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600 ring-2 ring-white">+{members.length - 6}</span>}
        </div>
      </div>
      {m.error && <p className="mx-4 mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200 sm:mx-5">{m.error}</p>}
      <ul className="divide-y divide-slate-100">
        {members.map((x) => {
          const self = x.id === selfId;
          const lastOwner = x.role === "owner" && owners < 2;
          const canRemove = !lastOwner && (manage || self);
          const busy = m.pending && m.busyId === x.id;
          return (
            <li key={x.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5 sm:px-5">
              <Avatar id={x.id} name={x.name} size="md" />
              <div className="min-w-0 flex-1 basis-40">
                <div className="flex items-center gap-2 truncate text-sm font-medium text-slate-900">
                  <span className="truncate">{x.name}</span>
                  {self && <span className="shrink-0 rounded-full bg-slate-100 px-1.5 py-px text-[10px] font-semibold text-slate-500">You</span>}
                </div>
                <div className="truncate text-xs text-slate-500">{x.email}</div>
              </div>
              <div className="ml-auto flex items-center gap-2">
                {busy && <Loader2 className="size-4 animate-spin text-slate-400" />}
                {manage && !lastOwner ? (
                  <select
                    aria-label={`Role for ${x.name}`}
                    value={x.role}
                    disabled={m.pending}
                    onChange={(e) => m.changeRole(x.id, e.target.value as MemberRole)}
                    className="h-8 rounded-lg border-0 bg-white pr-8 pl-2.5 text-[13px] font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 focus:ring-2 focus:ring-aqua-500"
                  >
                    {Object.entries(MEMBER_ROLES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                ) : (
                  <RoleChip role={x.role} />
                )}
                {canRemove &&
                  (m.confirmId === x.id ? (
                    <span className="flex items-center gap-1">
                      <Button size="sm" variant="danger" disabled={m.pending} onClick={() => m.remove(x.id)}>
                        {self ? "Leave" : "Remove"}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={m.cancel}>
                        Cancel
                      </Button>
                    </span>
                  ) : (
                    <Button size="sm" variant="ghost" aria-label={self ? "Leave journal" : `Remove ${x.name}`} title={self ? "Leave journal" : "Remove"} onClick={() => m.askRemove(x.id)} className="px-2 text-slate-400 hover:text-rose-600">
                      {self ? <LogOut className="size-4" /> : <Trash2 className="size-4" />}
                    </Button>
                  ))}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
