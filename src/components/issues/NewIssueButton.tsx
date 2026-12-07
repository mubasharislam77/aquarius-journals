"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus } from "lucide-react";
import { createIssue } from "@/app/actions/issues";
import { Button } from "@/components/ui/primitives";

export function NewIssueButton({ journalId, size = "md" }: { journalId: string; size?: "md" | "lg" }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <div className="flex flex-col items-end gap-1">
      <Button size={size} disabled={pending} onClick={() => start(async () => {
        const r = await createIssue(journalId);
        if (r && !r.ok) setError(r.error);
      })}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} New issue
      </Button>
      {error && <span className="text-xs text-rose-600">{error}</span>}
    </div>
  );
}
