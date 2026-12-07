"use client";

import { useLayoutEffect, useMemo, useState, useTransition, type RefObject } from "react";
import { addComment } from "@/app/actions/workflow";
import type { MemberDTO } from "@/lib/types";

export function useComposer(articleId: string, members: MemberDTO[], ref: RefObject<HTMLTextAreaElement | null>) {
  const [pending, start] = useTransition();
  const [draft, setDraft] = useState<{ body: string; caret: number | null }>({ body: "", caret: null });
  const body = draft.body;
  const [error, setError] = useState("");
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  useLayoutEffect(() => {
    if (draft.caret === null) return;
    ref.current?.focus();
    ref.current?.setSelectionRange(draft.caret, draft.caret);
  }, [draft, ref]);

  const matches = useMemo(() => {
    if (query === null) return [];
    const q = query.toLowerCase();
    return members.filter((m) => m.name.toLowerCase().includes(q) || m.email.toLowerCase().startsWith(q)).slice(0, 6);
  }, [query, members]);

  function track(value: string, caret: number) {
    setDraft({ body: value, caret: null });
    const before = value.slice(0, caret);
    const m = before.match(/(?:^|\s)@([\p{L}\p{N}._-]{0,30})$/u);
    setQuery(m ? m[1] : null);
    setActive(0);
  }

  function pick(member: MemberDTO) {
    const el = ref.current;
    const caret = el?.selectionStart ?? body.length;
    const before = body.slice(0, caret).replace(/@[\p{L}\p{N}._-]*$/u, `@${member.name} `);
    const next = before + body.slice(caret);
    setDraft({ body: next, caret: before.length });
    setQuery(null);
  }

  function submit() {
    if (!body.trim()) return;
    const mentions = members.filter((m) => body.includes(`@${m.name}`)).map((m) => m.id);
    setError("");
    start(async () => {
      const result = await addComment(articleId, { body, mentions });
      if (result.ok) setDraft({ body: "", caret: null });
      else setError(result.error);
    });
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (matches.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setActive((i) => (i + (e.key === "ArrowDown" ? 1 : matches.length - 1)) % matches.length);
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        pick(matches[active]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setQuery(null);
        return;
      }
    }
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      submit();
    }
  }

  return { pending, body, error, matches, active, track, pick, submit, onKeyDown };
}
