"use client";

import { useState, useTransition } from "react";
import { CheckCheck, Loader2, X } from "lucide-react";
import { applyIssue } from "@/app/actions/issues";
import type { ArticleSummary } from "@/lib/dal";
import type { Placement } from "@/lib/issues";
import { Button } from "@/components/ui/primitives";

export function ApplyDialog({ issueId, volume, issue, published, placed, byId, onClose }: { issueId: string; volume: string; issue: string; published: string; placed: Placement[]; byId: Map<string, ArticleSummary>; onClose: () => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const rows = placed.map((p) => {
    const a = byId.get(p.articleId);
    const before = a ? [a.volume && `Vol. ${a.volume}`, a.issue && `No. ${a.issue}`, a.fpage ? `pp. ${a.fpage}–${a.lpage}` : a.elocationId].filter(Boolean).join(", ") : "";
    const after = [volume && `Vol. ${volume}`, issue && `No. ${issue}`, p.fpage ? `pp. ${p.fpage}–${p.lpage}` : p.elocationId].filter(Boolean).join(", ");
    return { id: p.articleId, title: a?.title || "Untitled", before: before || "—", after, changed: before !== after || (!!published && a?.published !== published) };
  });
  const changed = rows.filter((r) => r.changed).length;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-navy-950/40 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <div className="aq-fade-up flex max-h-[85vh] w-full max-w-3xl flex-col rounded-3xl bg-white shadow-2xl ring-1 ring-slate-200" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Apply issue to articles">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Write issue details into the articles</h2>
            <p className="mt-1 text-sm text-slate-500">
              {changed} of {rows.length} article{rows.length === 1 ? "" : "s"} will change{published ? `, and their publication date becomes ${published}` : ""}. Nothing else is touched.
            </p>
          </div>
          <button onClick={onClose} className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-white text-xs text-slate-500">
              <tr>
                <th className="py-3 pr-3 font-medium">Article</th>
                <th className="py-3 pr-3 font-medium">Now</th>
                <th className="py-3 font-medium">After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className={r.changed ? "" : "opacity-50"}>
                  <td className="max-w-0 py-2.5 pr-3">
                    <span className="block truncate font-medium text-slate-800">{r.title}</span>
                  </td>
                  <td className="py-2.5 pr-3 whitespace-nowrap text-slate-400 line-through decoration-slate-300">{r.changed ? r.before : ""}</td>
                  <td className="py-2.5 whitespace-nowrap font-medium text-aqua-800">{r.after}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-slate-100 p-4">
          {error && <span className="mr-auto text-xs text-rose-600">{error}</span>}
          {done && <span className="mr-auto text-sm text-emerald-700">Done. Every article now carries the issue details.</span>}
          <Button variant="ghost" onClick={onClose}>
            {done ? "Close" : "Cancel"}
          </Button>
          {!done && (
            <Button disabled={pending || !rows.length} onClick={() => start(async () => {
              const r = await applyIssue(issueId);
              if (r.ok) setDone(true);
              else setError(r.error);
            })}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : <CheckCheck className="size-4" />} Apply to {rows.length} article{rows.length === 1 ? "" : "s"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
