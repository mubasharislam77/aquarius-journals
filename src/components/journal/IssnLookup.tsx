"use client";

import { useState } from "react";
import { Check, Loader2, Search } from "lucide-react";

export type LookupResult = { title: string; publisher: string; issnPrint: string; issnOnline: string; homepage: string; license: string; subjects: string[]; inDoaj: boolean; sources: string[] };

export function IssnLookup({ issn, onFound }: { issn: () => string; onFound: (j: LookupResult) => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const run = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/lookup/issn?issn=${encodeURIComponent(issn())}`);
      const data = (await res.json()) as { ok: boolean; journal?: LookupResult; error?: string };
      if (data.ok && data.journal) {
        onFound(data.journal);
        setMessage({ ok: true, text: `Filled from ${data.journal.sources.join(", ")}${data.journal.inDoaj ? " · listed in DOAJ" : ""}. Check the fields, then save.` });
      } else setMessage({ ok: false, text: data.error ?? "Lookup failed." });
    } catch {
      setMessage({ ok: false, text: "Lookup failed. Check your connection." });
    }
    setBusy(false);
  };
  return (
    <div className="rounded-2xl bg-gradient-to-r from-aqua-50 to-indigo-50 p-4 ring-1 ring-aqua-100 sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">Already have an ISSN?</p>
          <p className="text-xs text-slate-600">Type it in the Electronic ISSN field and look it up in Crossref, OpenAlex and DOAJ (free, no account needed).</p>
        </div>
        <button type="button" onClick={run} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-medium text-aqua-800 shadow-sm ring-1 ring-aqua-200 hover:bg-aqua-50 disabled:opacity-60">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />} Look up ISSN
        </button>
      </div>
      {message && (
        <p className={`mt-3 flex items-start gap-1.5 text-xs ${message.ok ? "text-emerald-700" : "text-rose-700"}`}>
          {message.ok && <Check className="mt-px size-3.5 shrink-0" />} {message.text}
        </p>
      )}
    </div>
  );
}
