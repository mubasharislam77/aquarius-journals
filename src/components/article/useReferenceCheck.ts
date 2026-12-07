"use client";

import { useEffect, useMemo, useState } from "react";
import type { Reference } from "@/lib/types";
import type { SaveStatus } from "@/components/article/autosave";
import { checkReferences, issueCounts, needsAttention, type RefIssue } from "@/lib/references/check";

type Cited = { checked: boolean; ids: Set<string> } | null;

export function useReferenceCheck(articleId: string, refs: Reference[], status: SaveStatus) {
  const [cited, setCited] = useState<Cited>(null);
  const savedRefs = status === "saved" ? refs : null;

  useEffect(() => {
    if (!savedRefs) return;
    const controller = new AbortController();
    fetch(`/api/articles/${articleId}/references/report?format=json`, { signal: controller.signal, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { checked: boolean; cited: string[] } | null) => {
        if (data) setCited({ checked: data.checked, ids: new Set(data.cited) });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [articleId, savedRefs]);

  const citedIds = cited?.checked ? cited.ids : undefined;
  const rows = useMemo(() => checkReferences(refs, citedIds), [refs, citedIds]);
  const counts = useMemo(() => issueCounts(rows), [rows]);
  const attention = rows.filter(needsAttention).length;
  const byId = useMemo(() => new Map(rows.map((r) => [r.ref.id, r.issues])), [rows]);
  const issuesFor = (id: string): RefIssue[] => byId.get(id) ?? [];
  return { rows, counts, attention, issuesFor, citedChecked: !!cited?.checked };
}
