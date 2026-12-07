import Link from "next/link";
import { ArrowRight, Wand2 } from "lucide-react";
import type { FixItem } from "@/lib/indexing/types";
import { Card } from "@/components/ui/primitives";
import { STATUS_META } from "@/components/indexing/status";

export function FixNext({ fixes }: { fixes: FixItem[] }) {
  const top = fixes.slice(0, 8);
  const max = Math.max(...top.map((f) => f.impact), 1);
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4 flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-aqua-400 to-indigo-500 text-white shadow-sm">
          <Wand2 className="size-4" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Fix next</h2>
          <p className="text-xs text-slate-500">Ranked by how much each fix raises your scores across all four schemes.</p>
        </div>
      </div>
      {top.length ? (
        <ol className="space-y-2">
          {top.map((f, i) => {
            const Icon = STATUS_META[f.status].icon;
            return (
              <li key={f.key}>
                <Link href={f.fix.href} className="group flex items-center gap-3 rounded-xl p-2.5 ring-1 ring-slate-200/80 transition hover:bg-slate-50 hover:ring-slate-300">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-600 tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
                      <Icon className={`size-3.5 shrink-0 ${STATUS_META[f.status].dot}`} />
                      <span className="truncate">{f.title}</span>
                    </span>
                    <span className="mt-0.5 line-clamp-1 text-xs text-slate-500">{f.evidence}</span>
                    <span className="mt-1.5 flex items-center gap-2">
                      <span className="h-1 w-16 overflow-hidden rounded-full bg-slate-100 sm:w-24">
                        <span className="aq-bar block h-full rounded-full bg-gradient-to-r from-aqua-500 to-indigo-500" style={{ width: `${Math.max(8, (f.impact / max) * 100)}%` }} />
                      </span>
                      <span className="truncate text-[11px] text-slate-400">{f.schemes.join(" · ")}</span>
                    </span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-aqua-600" />
                </Link>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">Everything Aquarius can check is in place. Keep publishing on schedule.</p>
      )}
    </Card>
  );
}
