"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import clsx from "clsx";
import { ArrowDown, ArrowUp, CheckCheck, FileArchive, GripVertical, Loader2, Plus, Printer, Rocket, Search, Trash2, Wand2, X } from "lucide-react";
import type { IssueDTO, JournalDTO } from "@/lib/types";
import type { ArticleSummary } from "@/lib/dal";
import { deleteIssue, setIssueStatus } from "@/app/actions/issues";
import { Button, Card, Field, inputClass } from "@/components/ui/primitives";
import { SaveIndicator } from "@/components/article/autosave";
import { StatusBadge } from "@/components/ui/status";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { ApplyDialog } from "@/components/issues/ApplyDialog";
import { useIssue } from "@/components/issues/useIssue";
import { BatchImport } from "@/components/issues/BatchImport";

type Props = { journal: JournalDTO; issue: IssueDTO; articles: ArticleSummary[]; taken: Record<string, string> };

export function IssueBuilder({ journal, issue, articles, taken }: Props) {
  const s = useIssue(issue, articles);
  const [query, setQuery] = useState("");
  const [dragging, setDragging] = useState<number | null>(null);
  const [applying, setApplying] = useState(false);
  const [pending, start] = useTransition();
  const inIssue = useMemo(() => new Set(s.draft.articles.map((a) => a.articleId)), [s.draft.articles]);
  const available = articles.filter((a) => !inIssue.has(a.id) && (!query.trim() || `${a.title} ${a.authors.join(" ")}`.toLowerCase().includes(query.toLowerCase())));
  const totalPages = s.draft.articles.reduce((n, a) => n + a.pages, 0);
  const saved = s.autosave.status === "saved";
  const lastPage = s.placed.at(-1)?.lpage;

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <div className="grid lg:grid-cols-[260px_minmax(0,1fr)]">
          <div className="aq-keep relative overflow-hidden p-6 text-white" style={{ background: `linear-gradient(150deg, ${journal.accent}, #0a1730 85%)` }}>
            <div className="aq-waves absolute inset-0" />
            <div className="relative">
              <div className="text-[11px] font-medium tracking-[0.18em] text-white/70 uppercase">{journal.abbreviation || journal.name}</div>
              <div className="mt-10 text-4xl font-semibold tracking-tight">Vol. {s.draft.volume || "–"}</div>
              <div className="text-lg text-white/80">
                No. {s.draft.issue || "–"} {s.draft.year && `· ${s.draft.year}`}
              </div>
              {s.draft.title && <div className="mt-2 text-sm text-white/80">{s.draft.title}</div>}
              <div className="mt-6 text-xs text-white/70">
                {s.draft.articles.length} articles · {s.draft.numbering === "pages" ? `${totalPages} pages` : "e-locators"}
              </div>
            </div>
          </div>
          <div className="grid gap-4 p-5 sm:grid-cols-3 sm:p-6">
            <Field label="Volume">
              <input value={s.draft.volume} onChange={(e) => s.set("volume", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Issue">
              <input value={s.draft.issue} onChange={(e) => s.set("issue", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Year">
              <input value={s.draft.year} inputMode="numeric" onChange={(e) => s.set("year", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Theme or title" hint="Optional" className="sm:col-span-2">
              <input value={s.draft.title} onChange={(e) => s.set("title", e.target.value)} placeholder="Special issue on digital learning" className={inputClass} />
            </Field>
            <Field label="Publication date">
              <input type="date" value={s.draft.published} onChange={(e) => s.set("published", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Numbering">
              <select value={s.draft.numbering} onChange={(e) => s.set("numbering", e.target.value as "pages" | "elocation")} className={inputClass}>
                <option value="pages">Continuous page numbers</option>
                <option value="elocation">Article numbers (e-locators)</option>
              </select>
            </Field>
            {s.draft.numbering === "pages" ? (
              <Field label="First page">
                <input type="number" min={1} value={s.draft.startPage} onChange={(e) => s.set("startPage", Number(e.target.value) || 1)} className={inputClass} />
              </Field>
            ) : (
              <Field label="Prefix" hint="e.g. e001">
                <input value={s.draft.elocationPrefix} onChange={(e) => s.set("elocationPrefix", e.target.value)} className={inputClass} />
              </Field>
            )}
            <div className="flex items-end">
              <SaveIndicator status={s.autosave.status} error={s.autosave.error} />
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="min-w-0">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Table of contents</h2>
              <p className="text-xs text-slate-500">Drag to reorder. Page counts are estimated from word counts; adjust them to match the final layout.</p>
            </div>
            {s.draft.articles.length > 0 && (
              <button onClick={s.reestimate} className="inline-flex items-center gap-1.5 text-xs font-medium text-aqua-700 hover:text-aqua-900">
                <Wand2 className="size-3.5" /> Re-estimate pages
              </button>
            )}
          </div>
          {s.draft.articles.length ? (
            <ol className="space-y-2">
              {s.placed.map((p, i) => {
                const a = s.byId.get(p.articleId);
                return (
                  <li
                    key={p.articleId}
                    draggable
                    onDragStart={() => setDragging(i)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragging !== null) s.move(dragging, i);
                      setDragging(null);
                    }}
                    onDragEnd={() => setDragging(null)}
                    className={clsx("flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 transition sm:p-4", dragging === i ? "opacity-40 ring-aqua-400" : "ring-slate-200/80")}
                  >
                    <GripVertical className="hidden size-4 shrink-0 cursor-grab text-slate-300 sm:block" />
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-600">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <Link href={`/articles/${p.articleId}/details`} className="line-clamp-2 text-sm font-medium text-slate-900 hover:text-aqua-800">
                        {a?.title || "Untitled article"}
                      </Link>
                      <div className="mt-0.5 truncate text-xs text-slate-500">{a?.authors.join(", ") || "No authors"}</div>
                    </div>
                    <div className="hidden text-right sm:block">
                      <div className="text-sm font-semibold tabular-nums text-aqua-800">{p.fpage ? `pp. ${p.fpage}–${p.lpage}` : p.elocationId}</div>
                      {s.draft.numbering === "pages" && (
                        <label className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500">
                          <input type="number" min={1} value={p.pages} onChange={(e) => s.setPages(p.articleId, Number(e.target.value))} className="w-14 rounded-md border-0 bg-slate-50 px-1.5 py-0.5 text-right text-xs ring-1 ring-slate-200" aria-label="Pages" /> pages
                        </label>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col sm:flex-row">
                      <button onClick={() => s.move(i, i - 1)} disabled={i === 0} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30" aria-label="Move up">
                        <ArrowUp className="size-4" />
                      </button>
                      <button onClick={() => s.move(i, i + 1)} disabled={i === s.placed.length - 1} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30" aria-label="Move down">
                        <ArrowDown className="size-4" />
                      </button>
                      <button onClick={() => s.remove(p.articleId)} className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Remove from issue">
                        <X className="size-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="grid h-48 place-items-center rounded-2xl border-2 border-dashed border-slate-200 text-center text-sm text-slate-400">
              <p>
                Add articles from the list on the right.
                <br />
                They appear here in reading order.
              </p>
            </div>
          )}
          {s.draft.articles.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-900 px-5 py-4 text-white">
              <div className="text-sm">
                <span className="font-semibold">{s.draft.articles.length} articles</span>
                <span className="text-slate-400"> · {s.draft.numbering === "pages" ? `pages ${s.draft.startPage}–${lastPage}` : "article numbers"}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <a href={`/api/issues/${issue.id}/print`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-sm font-medium ring-1 ring-white/15 hover:bg-white/20">
                  <Printer className="size-4" /> Print issue
                </a>
                <a href={saved ? `/api/issues/${issue.id}/zip` : undefined} aria-disabled={!saved} title={saved ? "One ZIP with every article, the contents page and a manifest" : "Wait for changes to save"} className={clsx("inline-flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-sm font-medium ring-1 ring-white/15 hover:bg-white/20", !saved && "pointer-events-none opacity-50")}>
                  <FileArchive className="size-4" /> Download issue ZIP
                </a>
                <Button disabled={!saved} onClick={() => setApplying(true)} title={saved ? undefined : "Wait for changes to save"}>
                  <CheckCheck className="size-4" /> Apply to articles
                </Button>
              </div>
            </div>
          )}
        </section>

        <aside className="min-w-0 space-y-4">
          <BatchImport issueId={issue.id} onImported={s.addImported} />
          <Card>
            <div className="border-b border-slate-100 p-4">
              <h2 className="text-sm font-semibold text-slate-900">Add articles</h2>
              <label className="relative mt-3 block">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" className={`${inputClass} pl-9`} />
              </label>
            </div>
            <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto">
              {available.map((a) => {
                const elsewhere = taken[a.id];
                return (
                  <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                    <ProgressRing value={a.progress} size={32} />
                    <div className="min-w-0 flex-1">
                      <div className="line-clamp-2 text-[13px] font-medium text-slate-800">{a.title || "Untitled article"}</div>
                      <div className="mt-1 flex items-center gap-2">
                        <StatusBadge status={a.status} />
                        {elsewhere && <span className="truncate text-[11px] text-slate-400">in {elsewhere}</span>}
                      </div>
                    </div>
                    <button onClick={() => s.add(a.id)} disabled={!!elsewhere} className="grid size-8 shrink-0 place-items-center rounded-lg bg-aqua-50 text-aqua-700 ring-1 ring-aqua-200 hover:bg-aqua-100 disabled:opacity-30" aria-label="Add to issue">
                      <Plus className="size-4" />
                    </button>
                  </li>
                );
              })}
              {!available.length && <li className="px-4 py-8 text-center text-sm text-slate-400">No more articles to add.</li>}
            </ul>
          </Card>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" disabled={pending} onClick={() => start(async () => void (await setIssueStatus(issue.id, issue.status === "published" ? "planning" : "published")))}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />} {issue.status === "published" ? "Back to planning" : "Mark issue published"}
            </Button>
            <Button variant="ghost" className="text-rose-600 hover:bg-rose-50 hover:text-rose-700" onClick={() => window.confirm("Delete this issue? Articles are kept; only the grouping is removed.") && start(async () => void (await deleteIssue(issue.id)))}>
              <Trash2 className="size-4" /> Delete issue
            </Button>
          </div>
        </aside>
      </div>
      {applying && <ApplyDialog issueId={issue.id} volume={s.draft.volume} issue={s.draft.issue} published={s.draft.published} placed={s.placed} byId={s.byId} onClose={() => setApplying(false)} />}
    </div>
  );
}
