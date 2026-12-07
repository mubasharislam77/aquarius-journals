"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import type { PublishHistory, PublishScope } from "@/lib/export/ojs-types";
import { checkDeposit, depositToCrossref, publishHistory, sendArticleToOjs } from "@/app/actions/integrations-publish";

const POLL_MS = 15_000;
const MAX_POLLS = 40;

export function usePublishHistory(scope: PublishScope, id: string, initial: PublishHistory) {
  const [history, setHistory] = useState(initial);
  const [error, setError] = useState<{ kind: "crossref" | "ojs"; text: string } | null>(null);
  const [depositing, startDeposit] = useTransition();
  const [sending, startSend] = useTransition();
  const [polling, setPolling] = useState(false);
  const polls = useRef(0);
  const open = history.deposits.filter((d) => d.status === "submitted" || d.status === "queued");
  const openKey = open.map((d) => d.id).join(",");

  const poll = useCallback(async () => {
    const ids = openKey.split(",").filter(Boolean);
    if (!ids.length) return;
    setPolling(true);
    const results = await Promise.all(ids.map((d) => checkDeposit(d)));
    setPolling(false);
    const fresh = new Map(results.flatMap((r) => (r.ok ? [[r.value.id, r.value] as const] : [])));
    setHistory((h) => ({ ...h, deposits: h.deposits.map((d) => fresh.get(d.id) ?? d) }));
  }, [openKey]);

  useEffect(() => {
    if (!openKey) return;
    polls.current = 0;
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible" || polls.current >= MAX_POLLS) return;
      polls.current += 1;
      void poll();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [openKey, poll]);

  const deposit = (urls: Record<string, string>) =>
    startDeposit(async () => {
      setError(null);
      const r = await depositToCrossref(scope, id, urls);
      if (!r.ok) return setError({ kind: "crossref", text: r.error });
      setHistory((h) => ({ ...h, deposits: [r.value, ...h.deposits] }));
      if (r.value.status === "error") setError({ kind: "crossref", text: r.value.message });
    });

  const send = () =>
    startSend(async () => {
      setError(null);
      const r = await sendArticleToOjs(id);
      if (!r.ok) return setError({ kind: "ojs", text: r.error });
      setHistory((h) => ({ ...h, publications: [r.value, ...h.publications] }));
    });

  const reload = async () => {
    const r = await publishHistory(scope, id);
    if (r.ok) setHistory(r.value);
  };

  return { history, error, depositing, sending, polling, openCount: open.length, deposit, send, checkNow: poll, reload };
}
