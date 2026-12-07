"use client";

import { useDeferredValue, useState } from "react";
import { BookOpenText, ClipboardCheck, DatabaseBackup, FileUp, Layers, ListTree, Paperclip, Rocket, Search, Users, X } from "lucide-react";
import { GUIDE } from "@/components/guide/content";

const ICONS = { BookOpenText, ClipboardCheck, DatabaseBackup, FileUp, Layers, ListTree, Paperclip, Rocket, Users };

function useGuideSearch() {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query.trim().toLowerCase());
  const sections = GUIDE.map((s) => ({
    ...s,
    items: deferred ? s.items.filter((i) => `${s.title} ${i.q} ${i.a}`.toLowerCase().includes(deferred)) : s.items,
  })).filter((s) => s.items.length);
  return { query, setQuery, sections };
}

export function GuideBrowser() {
  const { query, setQuery, sections } = useGuideSearch();
  return (
    <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <nav className="sticky top-24 grid gap-0.5 text-sm">
          {GUIDE.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="rounded-lg px-3 py-1.5 text-slate-600 hover:bg-white hover:text-slate-900">
              {s.title}
            </a>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search the guide — try “equation”, “ORCID” or “backup”"
            className="h-12 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-11 text-[15px] text-slate-900 shadow-sm outline-none placeholder:text-slate-400 focus:border-aqua-400 focus:ring-4 focus:ring-aqua-100"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100">
              <X className="size-4" />
            </button>
          )}
        </label>
        {!sections.length && <p className="mt-10 text-center text-sm text-slate-500">Nothing matches “{query}”.</p>}
        <div className="mt-6 grid gap-5">
          {sections.map((s) => {
            const Icon = ICONS[s.icon as keyof typeof ICONS] ?? BookOpenText;
            return (
              <section key={s.id} id={s.id} className="scroll-mt-24 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-start gap-3">
                  <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-aqua-50 text-aqua-700">
                    <Icon className="size-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">{s.title}</h2>
                    <p className="text-sm text-slate-500">{s.summary}</p>
                  </div>
                </div>
                <div className="mt-4 divide-y divide-slate-100">
                  {s.items.map((i) => (
                    <details key={i.q} open={Boolean(query)} className="group py-3">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-medium text-slate-800 [&::-webkit-details-marker]:hidden">
                        {i.q}
                        <span className="text-slate-400 transition group-open:rotate-45">+</span>
                      </summary>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">{i.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
