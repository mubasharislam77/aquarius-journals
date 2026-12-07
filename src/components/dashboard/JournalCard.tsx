import Link from "next/link";
import { ArrowUpRight, FileText } from "lucide-react";
import type { JournalDTO } from "@/lib/types";
import type { ArticleSummary } from "@/lib/dal";

export function monogram(j: { name: string; abbreviation: string }) {
  if (j.abbreviation) return j.abbreviation.replace(/[^A-Za-z0-9]/g, "").slice(0, 4).toUpperCase();
  return j.name.split(/\s+/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join("").slice(0, 3) || j.name.slice(0, 2).toUpperCase();
}

const SEGMENTS = [
  ["draft", "#cbd5e1"],
  ["production", "#06b6d4"],
  ["copyediting", "#f59e0b"],
  ["layout", "#0ea5e9"],
  ["ready", "#8b5cf6"],
  ["published", "#10b981"],
] as const;

export function JournalCard({ journal, articles }: { journal: JournalDTO; articles: ArticleSummary[] }) {
  const total = articles.length;
  const avg = total ? Math.round(articles.reduce((n, a) => n + a.progress, 0) / total) : 0;
  return (
    <Link href={`/journals/${journal.id}`} className="group aq-card-hover block min-w-0 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/80">
      <div className="aq-keep relative h-24 overflow-hidden" style={{ background: `linear-gradient(135deg, ${journal.accent}, #0a1730)` }}>
        <div className="aq-waves absolute inset-0 opacity-80" />
        {journal.hasLogo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/journals/${journal.id}/logo?v=${journal.logoVersion}`} alt="" className="absolute bottom-3 left-4 h-12 max-w-[60%] rounded-lg bg-white/95 object-contain p-1.5 shadow" />
        ) : (
          <span className="absolute bottom-3 left-4 grid h-12 min-w-12 place-items-center rounded-xl bg-white/15 px-2 text-lg font-bold tracking-wide text-white ring-1 ring-white/25 backdrop-blur">{monogram(journal)}</span>
        )}
        <ArrowUpRight className="absolute top-3 right-3 size-4 text-white/60 transition group-hover:text-white" />
      </div>
      <div className="p-5">
        <h3 className="line-clamp-2 font-semibold text-slate-900">{journal.name}</h3>
        <p className="mt-1 truncate text-xs text-slate-500">{[journal.publisher, journal.issnOnline && `eISSN ${journal.issnOnline}`].filter(Boolean).join(" · ") || "Add ISSN in settings"}</p>
        <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-slate-100">
          {total ? SEGMENTS.map(([s, color]) => {
            const n = articles.filter((a) => a.status === s).length;
            return n ? <span key={s} className="aq-bar h-full" style={{ width: `${(n / total) * 100}%`, background: color }} title={`${n} ${s}`} /> : null;
          }) : null}
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <FileText className="size-3.5" /> {total} article{total === 1 ? "" : "s"}
          </span>
          <span>{total ? `${avg}% avg. ready` : "No articles yet"}</span>
        </div>
      </div>
    </Link>
  );
}
