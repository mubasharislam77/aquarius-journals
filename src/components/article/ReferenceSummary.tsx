"use client";

import clsx from "clsx";
import type { ReactNode } from "react";
import { AlertTriangle, BookCheck, Copy, FileDown, FileWarning, Link2Off, Printer, Quote, ShieldAlert } from "lucide-react";
import type { CitationStyle } from "@/lib/types";
import type { RefIssue } from "@/lib/references/check";
import { buttonClass } from "@/components/ui/primitives";

export type RefFilter = RefIssue | "attention" | "missing-fields" | null;

type Tile = { key: RefFilter; label: string; value: number; icon: ReactNode; tone: string };

export function matchesFilter(filter: RefFilter, issues: RefIssue[]) {
  if (!filter) return true;
  if (filter === "attention") return issues.some((i) => i !== "missing-doi");
  if (filter === "missing-fields") return issues.some((i) => ["missing-authors", "missing-title", "missing-year", "missing-source"].includes(i));
  return issues.includes(filter);
}

export function ReferenceSummary({ articleId, total, attention, counts, citedChecked, filter, onFilter, style, ready }: {
  articleId: string;
  total: number;
  attention: number;
  counts: Record<RefIssue, number>;
  citedChecked: boolean;
  filter: RefFilter;
  onFilter: (f: RefFilter) => void;
  style: CitationStyle;
  ready: boolean;
}) {
  const missing = counts["missing-authors"] + counts["missing-title"] + counts["missing-year"] + counts["missing-source"];
  const tiles: Tile[] = [
    { key: "attention", label: "Need attention", value: attention, icon: <AlertTriangle className="size-4" />, tone: "bg-amber-50 text-amber-700 ring-amber-100" },
    { key: "missing-fields", label: "Missing fields", value: missing, icon: <FileWarning className="size-4" />, tone: "bg-rose-50 text-rose-700 ring-rose-100" },
    { key: "missing-doi", label: "No DOI", value: counts["missing-doi"], icon: <Link2Off className="size-4" />, tone: "bg-slate-100 text-slate-600 ring-slate-200" },
    { key: "malformed-doi", label: "Malformed DOI", value: counts["malformed-doi"], icon: <ShieldAlert className="size-4" />, tone: "bg-violet-50 text-violet-700 ring-violet-100" },
    { key: "duplicate", label: "Duplicates", value: counts.duplicate, icon: <Copy className="size-4" />, tone: "bg-orange-50 text-orange-700 ring-orange-100" },
    ...(citedChecked ? [{ key: "not-cited" as const, label: "Not cited", value: counts["not-cited"], icon: <Quote className="size-4" />, tone: "bg-sky-50 text-sky-700 ring-sky-100" }] : []),
  ];
  const report = `/api/articles/${articleId}/references/report`;
  const linkClass = (extra?: string) => buttonClass("secondary", "sm", clsx(!ready && "pointer-events-none opacity-50", extra));

  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/80">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-aqua-50/80 via-white to-white px-4 py-3">
        <button type="button" onClick={() => onFilter(null)} className="flex min-w-0 items-center gap-3 text-left">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-aqua-500 to-aqua-700 text-white shadow-sm">
            <BookCheck className="size-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-slate-900">Reference check</span>
            <span className="block text-xs text-slate-500">
              {total} references · {attention ? `${attention} need attention` : "all look complete"}
              {!citedChecked && " · citation check runs once the body has text"}
            </span>
          </span>
        </button>
        <div className="flex flex-wrap gap-2" title={ready ? undefined : "Wait for changes to save"}>
          <a href={ready ? `${report}?format=csv` : undefined} aria-disabled={!ready} className={linkClass()} download>
            <FileDown className="size-3.5" /> Download report
          </a>
          <a href={ready ? `${report}?format=html&style=${style}#print` : undefined} aria-disabled={!ready} target="_blank" rel="noreferrer" className={linkClass()}>
            <Printer className="size-3.5" /> Printable
          </a>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 lg:grid-cols-6">
        {tiles.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => onFilter(filter === t.key ? null : t.key)}
            aria-pressed={filter === t.key}
            className={clsx("flex min-w-0 items-center gap-2.5 rounded-xl p-2.5 text-left ring-1 transition", filter === t.key ? "bg-aqua-50 ring-aqua-300" : "ring-slate-200/70 hover:bg-slate-50")}
          >
            <span className={clsx("grid size-8 shrink-0 place-items-center rounded-lg ring-1", t.tone)}>{t.icon}</span>
            <span className="min-w-0">
              <span className="block text-lg leading-none font-semibold tabular-nums text-slate-900">{t.value}</span>
              <span className="mt-0.5 block truncate text-[11px] text-slate-500">{t.label}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
