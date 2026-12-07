import clsx from "clsx";
import { CheckCircle2, CircleDashed, CircleHelp, CircleX, Landmark } from "lucide-react";
import type { HjrsOutlook } from "@/lib/indexing/hjrs";
import { Card } from "@/components/ui/primitives";

const LADDER = [
  { cat: "Y", text: "Local journals meeting HEC’s criteria; Scopus, DOAJ, MEDLINE or CNKI journals" },
  { cat: "X", text: "Web of Science ESCI; Pakistani Scopus journals meeting HEC’s extra conditions" },
  { cat: "W", text: "Web of Science SCIE, SSCI or AHCI" },
] as const;

export function HjrsOutlookCard({ outlook }: { outlook: HjrsOutlook }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4 flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-rose-500 text-white shadow-sm">
          <Landmark className="size-4" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">HJRS category path</h2>
          <p className="text-xs text-slate-500">HEC assigns W, X and Y from where a journal is indexed (policy in force since 1 Oct 2024).</p>
        </div>
      </div>
      <ol className="grid gap-2 sm:grid-cols-3">
        {LADDER.map(({ cat, text }) => {
          const here = outlook.likely === cat;
          const next = outlook.nextTarget === cat;
          return (
            <li key={cat} className={clsx("rounded-xl p-3 ring-1", here ? "bg-amber-50 ring-amber-300" : next ? "bg-aqua-50 ring-aqua-200" : "bg-slate-50 ring-slate-200")}>
              <div className="flex items-center justify-between gap-2">
                <span className={clsx("grid size-8 place-items-center rounded-lg text-sm font-bold", here ? "bg-amber-400 text-navy-900" : next ? "bg-aqua-600 text-white" : "bg-white text-slate-500 ring-1 ring-slate-200")}>{cat}</span>
                {(here || next) && <span className={clsx("text-[10px] font-semibold tracking-wide uppercase", here ? "text-amber-800" : "text-aqua-800")}>{here ? "You are here" : "Next"}</span>}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">{text}</p>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-sm text-slate-700">{outlook.basis}</p>
      {outlook.declared && outlook.declared !== outlook.likely && <p className="mt-1 text-xs text-slate-500">Your profile records category {outlook.declared}.</p>}
      {outlook.steps.length > 0 && (
        <div className="mt-4">
          <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">To reach {outlook.nextTarget}</h3>
          <ul className="mt-2 space-y-1.5">
            {outlook.steps.map((s) => {
              const Icon = s.done === true ? CheckCircle2 : s.done === null ? CircleHelp : s.done === "partly" ? CircleDashed : CircleX;
              return (
                <li key={s.label} className="flex items-start gap-2 text-sm text-slate-700">
                  <Icon className={clsx("mt-0.5 size-4 shrink-0", s.done === true ? "text-emerald-600" : s.done === null ? "text-slate-400" : s.done === "partly" ? "text-amber-600" : "text-rose-500")} />
                  {s.label}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <p className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500 ring-1 ring-slate-200">
        HEC recognises local journals once a year after its call, and its expert committee judges content quality. Aquarius can’t compute citation metrics or check the Cabells list, so this is guidance, not a ruling.
      </p>
    </Card>
  );
}
