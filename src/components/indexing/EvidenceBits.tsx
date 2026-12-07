import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/primitives";
import { ProgressBar } from "@/components/ui/ProgressRing";

export const share = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

export function Tile({ icon: Icon, title, tint, children, className = "" }: { icon: LucideIcon; title: string; tint: string; children: ReactNode; className?: string }) {
  return (
    <Card className={`p-5 ${className}`}>
      <div className="mb-4 flex items-center gap-2.5">
        <span className={`grid size-8 place-items-center rounded-lg bg-gradient-to-br text-white shadow-sm ${tint}`}>
          <Icon className="size-4" />
        </span>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      </div>
      {children}
    </Card>
  );
}

export function Meter({ label, n, d, suffix }: { label: string; n: number; d: number; suffix?: string }) {
  const v = share(n, d);
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
        <span className="truncate text-slate-600">{label}</span>
        <span className="shrink-0 font-semibold text-slate-900 tabular-nums">
          {d ? `${v}%` : "—"} <span className="font-normal text-slate-400">{d ? `${n}/${d}${suffix ?? ""}` : ""}</span>
        </span>
      </div>
      <ProgressBar value={v} />
    </div>
  );
}

export function Fact({ label, value, ok }: { label: string; value: ReactNode; ok?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5 text-xs">
      <dt className="text-slate-500">{label}</dt>
      <dd className={`min-w-0 truncate text-right font-medium ${ok === false ? "text-rose-600" : ok ? "text-emerald-700" : "text-slate-900"}`}>{value}</dd>
    </div>
  );
}

export function YearBars({ data, target, unit }: { data: { year: number; n: number }[]; target?: number; unit: string }) {
  const max = Math.max(...data.map((d) => d.n), target ?? 0, 1);
  return (
    <div>
      <div className="flex h-24 items-end gap-2">
        {data.map((d) => (
          <div key={d.year} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[11px] font-semibold text-slate-700 tabular-nums">{d.n}</span>
            <span className={`w-full max-w-10 rounded-t-md ${target && d.n >= target ? "bg-gradient-to-t from-emerald-500 to-emerald-400" : "bg-gradient-to-t from-aqua-600 to-aqua-400"}`} style={{ height: `${Math.max(4, (d.n / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-2 border-t border-slate-200 pt-1">
        {data.map((d) => (
          <span key={d.year} className="flex-1 text-center text-[11px] text-slate-500 tabular-nums">{d.year}</span>
        ))}
      </div>
      <p className="mt-1 text-[11px] text-slate-400">{unit}{target ? ` · target ${target} a year` : ""}</p>
    </div>
  );
}

export function Chips({ items, empty }: { items: { name: string; n: number }[]; empty: string }) {
  if (!items.length) return <p className="text-xs text-slate-400">{empty}</p>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.slice(0, 8).map((c) => (
        <li key={c.name} className="inline-flex max-w-full items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700 ring-1 ring-slate-200">
          <span className="truncate">{c.name}</span> <span className="font-semibold tabular-nums">{c.n}</span>
        </li>
      ))}
    </ul>
  );
}
