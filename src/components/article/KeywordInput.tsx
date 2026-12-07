"use client";

import { useState } from "react";
import { X } from "lucide-react";

export function KeywordInput({ value, onChange }: { value: string[]; onChange: (next: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const add = (raw: string) => {
    const parts = raw.split(/[;,،؛]/).map((p) => p.trim()).filter(Boolean);
    if (!parts.length) return;
    const next = [...value];
    parts.forEach((p) => !next.some((k) => k.toLowerCase() === p.toLowerCase()) && next.push(p));
    onChange(next);
    setDraft("");
  };
  return (
    <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl bg-white px-2 py-1.5 shadow-sm ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-aqua-500">
      {value.map((k) => (
        <span key={k} className="inline-flex items-center gap-1 rounded-lg bg-aqua-50 py-1 pr-1 pl-2.5 text-[13px] font-medium text-aqua-900 ring-1 ring-aqua-200">
          {k}
          <button type="button" onClick={() => onChange(value.filter((v) => v !== k))} className="rounded p-0.5 text-aqua-700 hover:bg-aqua-100" aria-label={`Remove ${k}`}>
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        value={draft}
        onChange={(e) => (/[;,،؛]/.test(e.target.value) ? add(e.target.value) : setDraft(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(draft);
          } else if (e.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => add(draft)}
        placeholder={value.length ? "" : "Type a keyword and press Enter"}
        className="min-w-40 flex-1 border-0 bg-transparent px-1 py-1 text-sm focus:outline-none"
      />
    </div>
  );
}
