import Link from "next/link";
import { ArrowRight, Landmark } from "lucide-react";
import type { JournalDTO } from "@/lib/types";
import { portfolioReadiness } from "@/lib/indexing/load";
import { hjrsOutlook } from "@/lib/indexing/hjrs";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { scoreTone } from "@/components/indexing/status";

export async function PortfolioReadiness({ journals }: { journals: JournalDTO[] }) {
  if (!journals.length) return null;
  const rows = await portfolioReadiness(journals);
  const avg = Math.round(rows.reduce((n, r) => n + r.schemes[0].score, 0) / rows.length);
  return (
    <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/80">
      <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 bg-gradient-to-r from-amber-50 via-white to-aqua-50 p-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-rose-500 text-white shadow-sm">
          <Landmark className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-slate-900">HEC HJRS readiness</h2>
          <p className="text-xs text-slate-500">How each journal measures against HEC’s recognition criteria, with Scopus, Web of Science and DOAJ alongside.</p>
        </div>
        <div className="flex items-center gap-2">
          <ProgressRing value={avg} size={48} stroke={5} tone={scoreTone(avg)} />
          <span className="text-xs text-slate-500">
            Portfolio
            <br />
            average
          </span>
        </div>
      </div>
      <ul className="divide-y divide-slate-100">
        {rows.map((r) => {
          const [hjrs, ...others] = r.schemes;
          const outlook = hjrsOutlook(r.profile, r.evidence, hjrs);
          const next = r.fixes[0];
          return (
            <li key={r.journal.id}>
              <Link href={`/journals/${r.journal.id}/indexing`} className="group grid gap-3 p-4 transition hover:bg-slate-50 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <ProgressRing value={hjrs.score} size={44} stroke={5} tone={scoreTone(hjrs.score)} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-slate-900">{r.journal.name}</span>
                      <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold ${outlook.likely === "—" ? "bg-slate-100 text-slate-500" : "bg-amber-100 text-amber-800"}`}>{outlook.likely === "—" ? "Not yet" : `HJRS ${outlook.likely}`}</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{next ? `Next: ${next.title}` : "All checkable criteria in place"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 pl-14 sm:pl-0">
                  {others.map((s) => (
                    <span key={s.id} className="flex flex-col items-center text-[10px] text-slate-500">
                      <span className="text-sm font-semibold tabular-nums" style={{ color: scoreTone(s.score) }}>
                        {s.score}%
                      </span>
                      {s.short}
                    </span>
                  ))}
                  <ArrowRight className="size-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-aqua-600" />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
