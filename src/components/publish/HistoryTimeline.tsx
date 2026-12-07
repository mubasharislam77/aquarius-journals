"use client";

import { BadgeCheck, CheckCircle2, ExternalLink, History, Loader2, RefreshCw, Server, XCircle } from "lucide-react";
import type { DepositView, PublicationView, PublishHistory } from "@/lib/export/ojs-types";
import { Card } from "@/components/ui/primitives";
import { relativeTime } from "@/components/ui/status";
import { Pill, StatusChip } from "@/components/publish/StatusChip";

type Entry = { kind: "deposit"; at: string; d: DepositView } | { kind: "publication"; at: string; p: PublicationView };

function DepositEntry({ d, polling }: { d: DepositView; polling: boolean }) {
  const open = d.status === "submitted" || d.status === "queued";
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-slate-900">Crossref deposit</span>
        <StatusChip status={d.status} busy={open && polling} />
        <Pill tone={d.test ? "amber" : "violet"}>{d.test ? "Test" : "Live"}</Pill>
      </div>
      <p className="mt-1 text-[13px] break-words text-slate-600">{d.message}</p>
      {d.counts.records > 0 && (
        <p className="mt-1 text-xs text-slate-500">
          {d.counts.success} registered · {d.counts.warning} warnings · {d.counts.failure} failed
        </p>
      )}
      {d.diagnostics.some((x) => !/success/i.test(x.status)) && (
        <ul className="mt-2 space-y-1">
          {d.diagnostics
            .filter((x) => !/success/i.test(x.status))
            .map((x, i) => (
              <li key={i} className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs break-words text-rose-800 ring-1 ring-rose-200">
                <span className="font-semibold">{x.doi || "Record"}:</span> {x.message}
              </li>
            ))}
        </ul>
      )}
      <p className="mt-1 truncate font-mono text-[11px] text-slate-400" title={d.batchId}>
        Batch {d.batchId}
      </p>
    </>
  );
}

function PublicationEntry({ p }: { p: PublicationView }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-slate-900">{p.method === "api" ? "Sent to OJS" : "OJS package"}</span>
        <StatusChip status={p.status} />
        {p.ojsVersion && <Pill tone="slate">OJS {p.ojsVersion}</Pill>}
      </div>
      <p className="mt-1 text-[13px] break-words text-slate-600">{p.message}</p>
      {p.steps.length > 0 && (
        <ul className="mt-2 grid gap-1 sm:grid-cols-2">
          {p.steps.map((s, i) => (
            <li key={i} className="flex min-w-0 gap-1.5 text-xs text-slate-600" title={s.detail}>
              {s.ok ? <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600" /> : <XCircle className="size-3.5 shrink-0 text-rose-600" />}
              <span className="min-w-0 break-words">
                {s.label}
                {!s.ok && s.detail && <span className="text-rose-700"> · {s.detail}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {p.url && (
        <a href={p.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-aqua-700 hover:underline">
          Open submission #{p.submissionId} in OJS <ExternalLink className="size-3" />
        </a>
      )}
    </>
  );
}

type Props = { history: PublishHistory; polling: boolean; openCount: number; onCheck: () => void };

export function HistoryTimeline({ history, polling, openCount, onCheck }: Props) {
  const entries: Entry[] = [...history.deposits.map((d) => ({ kind: "deposit" as const, at: d.createdAt, d })), ...history.publications.map((p) => ({ kind: "publication" as const, at: p.createdAt, p }))].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center gap-3">
        <History className="size-4 text-aqua-700" />
        <h3 className="font-semibold text-slate-900">Publishing history</h3>
        {openCount > 0 && (
          <button type="button" onClick={onCheck} disabled={polling} className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-aqua-700 hover:bg-aqua-50 disabled:opacity-60">
            {polling ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />} Check {openCount} pending now
          </button>
        )}
      </div>
      {entries.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">Nothing sent yet. Deposits and OJS uploads appear here with their results.</p>
      ) : (
        <ol className="relative mt-4 space-y-5 border-l border-slate-200 pl-6">
          {entries.map((e) => (
            <li key={`${e.kind}-${e.kind === "deposit" ? e.d.id : e.p.id}`} className="relative min-w-0">
              <span className={`absolute top-0.5 -left-[37px] grid size-6 place-items-center rounded-full ring-4 ring-white ${e.kind === "deposit" ? "bg-amber-100 text-amber-700" : "bg-aqua-100 text-aqua-800"}`}>
                {e.kind === "deposit" ? <BadgeCheck className="size-3.5" /> : <Server className="size-3.5" />}
              </span>
              {e.kind === "deposit" ? <DepositEntry d={e.d} polling={polling} /> : <PublicationEntry p={e.p} />}
              <p className="mt-1 text-[11px] text-slate-400" suppressHydrationWarning>
                {relativeTime(e.at)}
                {(e.kind === "deposit" ? e.d.userName : e.p.userName) && ` · ${e.kind === "deposit" ? e.d.userName : e.p.userName}`}
              </p>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
