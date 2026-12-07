import Link from "next/link";
import clsx from "clsx";
import { Check, ChevronRight } from "lucide-react";

export type Task = { label: string; hint: string; href: string; done: boolean };

export function GettingStarted({ tasks }: { tasks: Task[] }) {
  const done = tasks.filter((t) => t.done).length;
  if (done === tasks.length) return null;
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Get set up</h3>
        <span className="text-xs font-medium text-slate-400">
          {done} of {tasks.length}
        </span>
      </div>
      <div className="mt-3 flex gap-1">
        {tasks.map((t) => (
          <span key={t.label} className={clsx("h-1.5 flex-1 rounded-full", t.done ? "bg-aqua-500" : "bg-slate-100")} />
        ))}
      </div>
      <ul className="mt-4 space-y-1">
        {tasks.map((t) => (
          <li key={t.label}>
            <Link href={t.href} className={clsx("group flex items-center gap-3 rounded-xl px-2 py-2", t.done ? "opacity-60" : "hover:bg-slate-50")}>
              <span className={clsx("grid size-6 shrink-0 place-items-center rounded-full ring-1", t.done ? "bg-aqua-600 text-white ring-aqua-600" : "bg-white text-transparent ring-slate-300")}>
                <Check className="size-3.5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className={clsx("block text-[13px] font-medium", t.done ? "text-slate-500 line-through" : "text-slate-800")}>{t.label}</span>
                <span className="block truncate text-[11px] text-slate-400">{t.hint}</span>
              </span>
              {!t.done && <ChevronRight className="size-4 text-slate-300 group-hover:text-aqua-600" />}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
