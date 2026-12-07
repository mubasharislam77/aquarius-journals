"use client";

import { useState, useTransition } from "react";
import { createInvite, renewInvite, revokeInvite, type InviteResult } from "@/app/actions/team";
import type { MemberRole } from "@/lib/types";

export type IssuedLink = { email: string; url: string };

export function useInvites(journalId: string) {
  const [pending, start] = useTransition();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<MemberRole>("editor");
  const [error, setError] = useState("");
  const [issued, setIssued] = useState<IssuedLink | null>(null);
  const [busyId, setBusyId] = useState("");

  function accept(result: InviteResult) {
    if (!result.ok) return setError(result.error);
    setIssued({ email: result.email, url: `${window.location.origin}/invite/${result.token}` });
  }

  return {
    pending,
    email,
    setEmail,
    role,
    setRole,
    error,
    issued,
    busyId,
    dismiss: () => setIssued(null),
    submit: () => {
      setError("");
      start(async () => {
        const result = await createInvite(journalId, { email, role });
        accept(result);
        if (result.ok) setEmail("");
      });
    },
    renew: (id: string) => {
      setError("");
      setBusyId(id);
      start(async () => {
        accept(await renewInvite(id));
        setBusyId("");
      });
    },
    revoke: (id: string) => {
      setError("");
      setBusyId(id);
      start(async () => {
        const result = await revokeInvite(id);
        if (!result.ok) setError(result.error);
        setBusyId("");
      });
    },
  };
}
