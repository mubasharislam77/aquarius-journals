"use client";

import { Trash2 } from "lucide-react";
import type { Footnote } from "@/lib/types";

export function FootnotesPanel({ notes, order, focusId, onChange, onRemove }: { notes: Footnote[]; order: string[]; focusId: string | null; onChange: (id: string, html: string) => void; onRemove: (id: string) => void }) {
  const ordered = order.map((id) => notes.find((n) => n.id === id)).filter((n): n is Footnote => !!n);
  if (!ordered.length) return <p className="px-2 text-xs text-slate-400">No footnotes. Use the ¹ button to add one at the cursor.</p>;
  return (
    <ol className="space-y-2">
      {ordered.map((n, i) => (
        <li key={n.id} className="group rounded-xl bg-white p-2 ring-1 ring-slate-200 focus-within:ring-aqua-400">
          <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-400">
            <span className="grid size-5 place-items-center rounded-full bg-aqua-100 text-aqua-800">{i + 1}</span>
            <button onClick={() => onRemove(n.id)} className="opacity-0 transition group-hover:opacity-100 hover:text-rose-600" aria-label="Remove footnote">
              <Trash2 className="size-3.5" />
            </button>
          </div>
          <textarea
            autoFocus={focusId === n.id}
            value={n.html.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&amp;/g, "&")}
            onChange={(e) => onChange(n.id, e.target.value.replace(/&/g, "&amp;").replace(/</g, "&lt;"))}
            rows={2}
            placeholder="Footnote text"
            className="w-full resize-y rounded-lg border-0 bg-slate-50 p-2 text-xs leading-relaxed text-slate-700 focus:ring-1 focus:ring-aqua-400"
          />
        </li>
      ))}
    </ol>
  );
}
