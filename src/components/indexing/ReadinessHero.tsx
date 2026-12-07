import { Award, ShieldCheck } from "lucide-react";
import type { SchemeResult } from "@/lib/indexing/types";
import type { HjrsOutlook } from "@/lib/indexing/hjrs";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { scoreTone, scoreWord } from "@/components/indexing/status";

export function ReadinessHero({ name, schemes, outlook }: { name: string; schemes: SchemeResult[]; outlook: HjrsOutlook }) {
  return (
    <section className="aq-hero relative overflow-hidden rounded-3xl text-white shadow-xl shadow-navy-900/10">
      <div className="aq-waves pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-aqua-400/20 blur-3xl" />
      <div className="relative grid gap-6 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-aqua-100 ring-1 ring-white/15">
            <ShieldCheck className="size-3.5" /> Indexing readiness
          </span>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{name}</h1>
          <p className="mt-2 max-w-xl text-sm text-slate-300">Measured from your journal profile and the articles and issues produced in Aquarius, against the published criteria of HEC, Scopus, Web of Science and DOAJ.</p>
          <div className="mt-4 inline-flex max-w-full items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/10 backdrop-blur">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 text-lg font-bold text-navy-900">{outlook.likely}</span>
            <span className="min-w-0 text-xs text-slate-300">
              <span className="flex items-center gap-1 text-sm font-semibold text-white">
                <Award className="size-4 text-amber-300" /> {outlook.likely === "—" ? "Not yet HJRS-ready" : `Likely HJRS category ${outlook.likely}`}
              </span>
              <span className="line-clamp-2">{outlook.basis}</span>
            </span>
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-[560px]">
          {schemes.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="flex flex-col items-center rounded-2xl bg-white/10 px-3 py-4 text-center ring-1 ring-white/10 backdrop-blur transition hover:bg-white/15">
                <ProgressRing value={s.score} size={76} stroke={7} tone={scoreTone(s.score)} />
                <span className="mt-2 text-sm font-semibold">{s.short}</span>
                <span className="text-[11px] text-slate-300">
                  {scoreWord(s.score)} · {s.met}/{s.total} met
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
