"use client";

import { Clock, Loader2, RefreshCw, Send, UserPlus, XCircle } from "lucide-react";
import { MEMBER_ROLES, type InviteDTO, type MemberRole } from "@/lib/types";
import { ROLE_HINTS } from "@/lib/permissions";
import { Button, Card, Field, inputClass } from "@/components/ui/primitives";
import { RoleChip } from "@/components/team/Avatar";
import { CopyLink } from "@/components/team/CopyLink";
import { useInvites } from "@/components/team/useInvites";
import { relativeTime } from "@/components/ui/status";

function daysLeft(iso: string) {
  const d = Math.ceil((new Date(iso).getTime() - Date.now()) / 864e5);
  return d <= 1 ? "expires today" : `${d} days left`;
}

export function InvitePanel({ journalId, journalName, invites }: { journalId: string; journalName: string; invites: InviteDTO[] }) {
  const s = useInvites(journalId);
  return (
    <Card className="p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <UserPlus className="size-4 text-aqua-600" /> Invite someone
      </h2>
      <p className="mt-1 text-xs text-slate-500">You get a private link to send however you like. No email service needed.</p>
      <form
        className="mt-4 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          s.submit();
        }}
      >
        <Field label="Email address">
          <input type="email" required value={s.email} onChange={(e) => s.setEmail(e.target.value)} placeholder="colleague@umt.edu.pk" className={inputClass} />
        </Field>
        <Field label="Role" hint={ROLE_HINTS[s.role]}>
          <select value={s.role} onChange={(e) => s.setRole(e.target.value as MemberRole)} className={inputClass}>
            {Object.entries(MEMBER_ROLES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
        {s.error && <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200">{s.error}</p>}
        <Button type="submit" className="w-full" disabled={s.pending || !s.email}>
          {s.pending && !s.busyId ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Create invite link
        </Button>
      </form>
      {s.issued && (
        <div className="mt-4">
          <CopyLink link={s.issued} journalName={journalName} onClose={s.dismiss} />
        </div>
      )}
      <div className="mt-6">
        <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Pending invites · {invites.length}</h3>
        {!invites.length ? (
          <p className="mt-2 rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-400">No pending invites</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {invites.map((i) => (
              <li key={i.id} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-sm font-medium text-slate-800">{i.email}</span>
                  <RoleChip role={i.role} />
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3" /> {daysLeft(i.expiresAt)} · sent {relativeTime(i.createdAt)}
                  </span>
                  <span className="flex gap-1">
                    <button type="button" disabled={s.pending} onClick={() => s.renew(i.id)} className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-medium text-aqua-700 hover:bg-aqua-50 disabled:opacity-50">
                      {s.busyId === i.id ? <Loader2 className="size-3 animate-spin" /> : <RefreshCw className="size-3" />} New link
                    </button>
                    <button type="button" disabled={s.pending} onClick={() => s.revoke(i.id)} className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50">
                      <XCircle className="size-3" /> Revoke
                    </button>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
