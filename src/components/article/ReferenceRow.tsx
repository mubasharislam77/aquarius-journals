"use client";

import clsx from "clsx";
import { AlertTriangle, ChevronDown, ExternalLink, Quote, RotateCcw, Trash2 } from "lucide-react";
import type { CitationStyle, Reference } from "@/lib/types";
import { isValidDoi, parseReference } from "@/lib/references/parse";
import { formatReference } from "@/lib/references/format";
import { REF_ISSUES, type RefIssue } from "@/lib/references/check";
import { Button, Field, inputClass } from "@/components/ui/primitives";

const TONE: Partial<Record<RefIssue, string>> = {
  "missing-doi": "bg-slate-50 text-slate-600 ring-slate-200",
  "not-cited": "bg-sky-50 text-sky-700 ring-sky-200",
};

export function RefRow({ item, index, style, open, issues, onToggle, onChange, onRemove }: {
  item: Reference;
  index: number;
  style: CitationStyle;
  open: boolean;
  issues: RefIssue[];
  onToggle: () => void;
  onChange: (patch: Partial<Reference>) => void;
  onRemove: () => void;
}) {
  const field = (key: keyof Reference, label: string, className?: string) => (
    <Field label={label} className={className}>
      <input value={item[key] as string} onChange={(e) => onChange({ [key]: e.target.value })} className={inputClass} />
    </Field>
  );
  return (
    <li className={clsx("rounded-xl bg-white ring-1 transition", open ? "ring-aqua-300 shadow-sm" : "ring-slate-200/80 hover:ring-slate-300")}>
      <div className="flex cursor-pointer items-start gap-3 px-4 py-3" onClick={onToggle}>
        <span className="mt-0.5 w-6 shrink-0 text-right text-xs font-semibold tabular-nums text-slate-400">{index + 1}</span>
        <div className="min-w-0 flex-1">
          <div dir="auto" className="aq-prose text-sm leading-relaxed text-slate-700 [overflow-wrap:anywhere]" dangerouslySetInnerHTML={{ __html: formatReference(item, style) }} />
          {issues.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {issues.map((i) => (
                <span key={i} className={clsx("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1", TONE[i] ?? "bg-amber-50 text-amber-800 ring-amber-200")}>
                  {i === "not-cited" ? <Quote className="size-3" /> : <AlertTriangle className="size-3" />} {REF_ISSUES[i]}
                </span>
              ))}
            </div>
          )}
        </div>
        <ChevronDown className={clsx("mt-0.5 size-4 shrink-0 text-slate-400 transition", open && "rotate-180")} />
      </div>
      {open && (
        <div className="grid gap-3 border-t border-slate-100 px-4 py-4 sm:grid-cols-6">
          <Field label="Authors" hint="One per line: Surname, Initials" className="sm:col-span-6">
            <textarea
              rows={Math.min(Math.max(item.authors.length, 2), 6)}
              value={item.authors.join("\n")}
              onChange={(e) => onChange({ authors: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })}
              className={inputClass}
            />
          </Field>
          {field("title", "Title", "sm:col-span-6")}
          {field("source", "Journal / source", "sm:col-span-3")}
          {field("year", "Year")}
          {field("volume", "Volume")}
          {field("issue", "Issue")}
          {field("pages", "Pages", "sm:col-span-2")}
          <Field label="DOI" className="sm:col-span-3" error={item.doi && !isValidDoi(item.doi) ? "Should look like 10.1234/abc" : false}>
            <div className="flex gap-2">
              <input value={item.doi} onChange={(e) => onChange({ doi: e.target.value.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").trim() })} className={inputClass} />
              {item.doi && isValidDoi(item.doi) && (
                <a href={`https://doi.org/${item.doi}`} target="_blank" rel="noreferrer" className="grid w-10 shrink-0 place-items-center rounded-xl text-aqua-700 ring-1 ring-aqua-200 hover:bg-aqua-50" title="Open DOI">
                  <ExternalLink className="size-4" />
                </a>
              )}
            </div>
          </Field>
          {field("url", "URL", "sm:col-span-6")}
          <Field label="Original text" className="sm:col-span-6">
            <textarea rows={2} value={item.raw} onChange={(e) => onChange({ raw: e.target.value })} className={`${inputClass} font-mono text-xs`} />
          </Field>
          <div className="flex justify-between sm:col-span-6">
            <Button size="sm" variant="secondary" onClick={() => onChange({ ...parseReference(item.raw), id: item.id })} disabled={!item.raw}>
              <RotateCcw className="size-3.5" /> Re-read from original text
            </Button>
            <Button size="sm" variant="danger" onClick={onRemove}>
              <Trash2 className="size-3.5" /> Remove
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
