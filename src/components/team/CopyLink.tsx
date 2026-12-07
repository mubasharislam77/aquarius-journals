"use client";

import { useState } from "react";
import { Check, Copy, Mail, X } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import type { IssuedLink } from "@/components/team/useInvites";

export function CopyLink({ link, journalName, onClose }: { link: IssuedLink; journalName: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const mail = `mailto:${encodeURIComponent(link.email)}?subject=${encodeURIComponent(`Join ${journalName} on Aquarius`)}&body=${encodeURIComponent(`You’ve been invited to help produce ${journalName}.\n\nAccept the invite here (valid for 7 days):\n${link.url}`)}`;
  return (
    <div className="aq-fade-up rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-emerald-800">Invite ready for {link.email}</p>
          <p className="mt-0.5 text-xs text-emerald-700">Copy the link now. It works once, for 7 days, and only for this email address.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Dismiss" className="rounded-md p-1 text-emerald-700 hover:bg-emerald-100">
          <X className="size-4" />
        </button>
      </div>
      <div className="mt-3 flex min-w-0 items-center gap-2 rounded-xl bg-white p-1.5 pl-3 ring-1 ring-emerald-200">
        <code data-testid="invite-link" className="min-w-0 flex-1 truncate text-xs text-slate-700">
          {link.url}
        </code>
        <Button
          size="sm"
          onClick={async () => {
            await navigator.clipboard?.writeText(link.url).catch(() => {});
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <a href={mail} className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 hover:underline">
        <Mail className="size-3.5" /> Open in your email app
      </a>
    </div>
  );
}
