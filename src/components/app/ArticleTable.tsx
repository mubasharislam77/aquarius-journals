"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { ARTICLE_STATUSES, ARTICLE_TYPES, type ArticleStatus } from "@/lib/types";
import type { ArticleSummary } from "@/lib/dal";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { inputClass } from "@/components/ui/primitives";
import { StatusBadge, relativeTime } from "@/components/ui/status";

type Row = ArticleSummary;

function Avatars({ names }: { names: string[] }) {
  const shown = names.slice(0, 3);
  return (
    <span className="flex -space-x-1.5">
      {shown.map((n, i) => (
        <span key={i} title={n} className="grid size-6 place-items-center rounded-full bg-gradient-to-br from-aqua-400 to-indigo-500 text-[9px] font-semibold text-white ring-2 ring-white">
          {n.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
        </span>
      ))}
      {names.length > 3 && <span className="grid size-6 place-items-center rounded-full bg-slate-100 text-[9px] font-semibold text-slate-600 ring-2 ring-white">+{names.length - 3}</span>}
    </span>
  );
}

export function ArticleTable({ rows }: { rows: Row[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<ArticleStatus | "all">("all");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => (status === "all" || r.status === status) && (!q || `${r.title} ${r.authors.join(" ")}`.toLowerCase().includes(q)));
  }, [rows, query, status]);
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: rows.length };
    rows.forEach((r) => (c[r.status] = (c[r.status] ?? 0) + 1));
    return c;
  }, [rows]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="-mx-1 flex max-w-full gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap">
          {(["all", ...Object.keys(ARTICLE_STATUSES)] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s as ArticleStatus | "all")}
              className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition ${status === s ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
            >
              {s === "all" ? "All" : ARTICLE_STATUSES[s as ArticleStatus]} <span className="ml-1 text-slate-400">{counts[s] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title or author" className={`${inputClass} pl-9`} />
        </div>
      </div>
      <ul className="mt-4 space-y-2 md:hidden">
        {filtered.map((r) => (
          <li key={r.id}>
            <Link href={`/articles/${r.id}/details`} className="block rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80 active:bg-aqua-50/50">
              <div className="flex items-start gap-3">
                <ProgressRing value={r.progress} size={36} />
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-2 font-medium text-slate-900">{r.title || "Untitled article"}</div>
                  <div className="mt-0.5 line-clamp-1 text-xs text-slate-500">{r.authors.join(", ") || "No authors yet"}</div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <StatusBadge status={r.status} />
                <span className="text-xs text-slate-400">{relativeTime(r.updatedAt)}</span>
              </div>
            </Link>
          </li>
        ))}
        {!filtered.length && <li className="rounded-2xl bg-white px-4 py-10 text-center text-sm text-slate-500 ring-1 ring-slate-200/80">No articles match.</li>}
      </ul>
      <div className="mt-4 hidden overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/80 md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
            <tr>
              <th className="w-14 py-3 pl-5">Ready</th>
              <th className="w-[45%] px-5 py-3">Article</th>
              <th className="hidden px-5 py-3 xl:table-cell">Authors</th>
              <th className="hidden px-5 py-3 lg:table-cell">Type</th>
              <th className="hidden px-5 py-3 lg:table-cell">Issue</th>
              <th className="px-5 py-3">Status</th>
              <th className="hidden px-5 py-3 text-right sm:table-cell">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((r) => (
              <tr key={r.id} className="group transition hover:bg-aqua-50/40">
                <td className="py-3.5 pl-5">
                  <ProgressRing value={r.progress} size={36} />
                </td>
                <td className="max-w-0 px-5 py-3.5">
                  <Link href={`/articles/${r.id}/details`} className="block">
                    <div className="truncate font-medium text-slate-900 group-hover:text-aqua-800">{r.title || "Untitled article"}</div>
                    <div className="truncate text-xs text-slate-500">{[r.authors.join(", ") || "No authors yet", r.words ? `${r.words.toLocaleString()} words` : ""].filter(Boolean).join(" · ")}</div>
                  </Link>
                </td>
                <td className="hidden px-5 py-3.5 xl:table-cell">
                  <Avatars names={r.authors} />
                </td>
                <td className="hidden px-5 py-3.5 text-slate-600 lg:table-cell">{ARTICLE_TYPES[r.articleType]}</td>
                <td className="hidden px-5 py-3.5 text-slate-600 lg:table-cell">{[r.volume && `Vol. ${r.volume}`, r.issue && `No. ${r.issue}`].filter(Boolean).join(", ") || "—"}</td>
                <td className="px-5 py-3.5">
                  <StatusBadge status={r.status} />
                </td>
                <td className="hidden px-5 py-3.5 text-right text-xs text-slate-500 sm:table-cell">{relativeTime(r.updatedAt)}</td>
              </tr>
            ))}
            {!filtered.length && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                  No articles match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
