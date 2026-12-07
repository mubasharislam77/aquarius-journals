import Link from "next/link";
import clsx from "clsx";
import { ARTICLE_STATUSES, type ArticleStatus } from "@/lib/types";
import type { ArticleSummary } from "@/lib/dal";
import { ProgressBar } from "@/components/ui/ProgressRing";

const COLUMNS: { status: ArticleStatus; dot: string; head: string; hint: string }[] = [
  { status: "draft", dot: "bg-slate-400", head: "from-slate-100", hint: "Waiting for a manuscript" },
  { status: "production", dot: "bg-aqua-500", head: "from-aqua-50", hint: "Being prepared" },
  { status: "ready", dot: "bg-violet-500", head: "from-violet-50", hint: "Checks passed, awaiting release" },
  { status: "published", dot: "bg-emerald-500", head: "from-emerald-50", hint: "Live" },
];

const IN_PRODUCTION: ArticleStatus[] = ["production", "copyediting", "layout"];

export function Pipeline({ articles, journals }: { articles: ArticleSummary[]; journals: Map<string, { name: string; accent: string }> }) {
  return (
    <div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {COLUMNS.map((col) => {
          const items = articles.filter((a) => (col.status === "production" ? IN_PRODUCTION.includes(a.status) : a.status === col.status));
          return (
            <div key={col.status} className="flex min-w-0 flex-col rounded-2xl bg-white/70 ring-1 ring-slate-200/80">
              <div className={clsx("flex items-center justify-between rounded-t-2xl bg-gradient-to-b to-transparent px-4 pt-3.5 pb-2", col.head)}>
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <span className={clsx("size-2 rounded-full", col.dot)} /> {ARTICLE_STATUSES[col.status]}
                  </div>
                  <div className="text-[11px] text-slate-400">{col.hint}</div>
                </div>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-600 ring-1 ring-slate-200">{items.length}</span>
              </div>
              <div className="flex-1 space-y-2 p-3">
                {items.slice(0, 4).map((a) => {
                  const j = journals.get(a.journalId);
                  return (
                    <Link key={a.id} href={`/articles/${a.id}/details`} className="aq-card-hover block rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200/80">
                      <div className="line-clamp-2 text-[13px] leading-snug font-medium text-slate-800">{a.title || "Untitled article"}</div>
                      <div className="mt-1 flex items-center gap-1.5 truncate text-[11px] text-slate-400">
                        <span className="size-1.5 shrink-0 rounded-full" style={{ background: j?.accent }} />
                        <span className="truncate">{j?.name}</span>
                      </div>
                      <div className="mt-2.5 flex items-center gap-2">
                        <ProgressBar value={a.progress} className="flex-1" />
                        <span className="text-[10px] font-medium tabular-nums text-slate-500">{a.progress}%</span>
                      </div>
                    </Link>
                  );
                })}
                {items.length > 4 && <p className="px-1 text-xs text-slate-400">+{items.length - 4} more</p>}
                {!items.length && <div className="grid h-20 place-items-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">Nothing here</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
