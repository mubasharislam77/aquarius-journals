"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { changeMemberRole, removeMember } from "@/app/actions/team";
import type { MemberRole } from "@/lib/types";

export function useMemberActions(journalId: string, selfId: string) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busyId, setBusyId] = useState("");
  const [confirmId, setConfirmId] = useState("");
  const [error, setError] = useState("");

  function run(id: string, fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setBusyId(id);
    setError("");
    start(async () => {
      const result = await fn();
      setBusyId("");
      setConfirmId("");
      if (!result.ok) setError(result.error ?? "Something went wrong.");
      else after?.();
    });
  }

  return {
    pending,
    busyId,
    confirmId,
    error,
    askRemove: (id: string) => setConfirmId(id),
    cancel: () => setConfirmId(""),
    changeRole: (id: string, role: MemberRole) => run(id, () => changeMemberRole(journalId, id, role)),
    remove: (id: string) => run(id, () => removeMember(journalId, id), id === selfId ? () => router.push("/dashboard") : undefined),
  };
}
