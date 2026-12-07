import Link from "next/link";
import { ArrowRight, BookOpenCheck, ExternalLink } from "lucide-react";
import type { SchemeResult } from "@/lib/indexing/types";
import { Card } from "@/components/ui/primitives";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { StatusPill, scoreTone } from "@/components/indexing/status";

export function SchemePanel({ scheme }: { scheme: SchemeResult }) {
  const counts = (["met", "partly", "missing", "unknown"] as const).map((s) => [s, scheme.criteria.filter((c) => c.status === s).length] as const);
  return (
    <Card id={scheme.id} className="scroll-mt-20 overflow-hidden">
      <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white p-5 sm:p-6">
        <ProgressRing value={scheme.score} size={60} stroke={6} tone={scoreTone(scheme.score)} />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-slate-900">{scheme.name}</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{scheme.summary}</p>
        </div>
        <div className="flex w-full flex-wrap gap-1.5">
          {counts.map(([s, n]) => (n ? <StatusPill key={s} status={s} count={n} className="tabular-nums" /> : null))}
        </div>
      </div>
      <ul className="divide-y divide-slate-100">
        {scheme.criteria.map((c) => (
          <li key={c.id} className="grid gap-2 px-5 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-slate-900">{c.title}</span>
                {!c.official && <span className="rounded-full bg-violet-50 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700 ring-1 ring-violet-200">Good practice</span>}
              </div>
              <p className="mt-0.5 text-xs text-slate-500">{c.requirement}</p>
              <p className="mt-1.5 text-[13px] text-slate-700">{c.evidence}</p>
              {c.fix && (
                <Link href={c.fix.href} className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-aqua-700 hover:text-aqua-900">
                  {c.fix.label} <ArrowRight className="size-3" />
                </Link>
              )}
            </div>
            <StatusPill status={c.status} className="self-start" />
          </li>
        ))}
      </ul>
      <div className="space-y-2 border-t border-slate-100 bg-slate-50/60 px-5 py-4 text-xs text-slate-500 sm:px-6">
        {scheme.notes.map((n) => (
          <p key={n}>{n}</p>
        ))}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
          <span className="inline-flex items-center gap-1 font-medium text-slate-600">
            <BookOpenCheck className="size-3.5" /> Sources, checked {scheme.checkedOn}:
          </span>
          {scheme.sources.map((s) => (
            <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1 text-aqua-700 hover:underline">
              <span className="truncate">{s.label}</span> <ExternalLink className="size-3 shrink-0" />
            </a>
          ))}
        </div>
      </div>
    </Card>
  );
}
