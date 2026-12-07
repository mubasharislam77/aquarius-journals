"use client";

import { useState, useTransition } from "react";
import { assignArticle, setDueDate } from "@/app/actions/workflow";

export function useAssignment(articleId: string, assigneeId: string | null, dueDate: string | null) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [assignee, setAssignee] = useState(assigneeId ?? "");
  const [due, setDue] = useState(dueDate ? dueDate.slice(0, 10) : "");

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, rollback: () => void) {
    setError("");
    start(async () => {
      const result = await fn();
      if (!result.ok) {
        rollback();
        setError(result.error ?? "Couldn’t save.");
      }
    });
  }

  return {
    pending,
    error,
    assignee,
    due,
    assign: (id: string) => {
      const before = assignee;
      setAssignee(id);
      run(() => assignArticle(articleId, id || null), () => setAssignee(before));
    },
    setDue: (value: string) => {
      const before = due;
      setDue(value);
      run(() => setDueDate(articleId, value || null), () => setDue(before));
    },
  };
}
