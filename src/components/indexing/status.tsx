import clsx from "clsx";
import { CheckCircle2, CircleDashed, CircleHelp, CircleX } from "lucide-react";
import type { Status } from "@/lib/indexing/types";

export const STATUS_META: Record<Status, { label: string; icon: typeof CheckCircle2; pill: string; dot: string }> = {
  met: { label: "Met", icon: CheckCircle2, pill: "bg-emerald-50 text-emerald-700 ring-emerald-200", dot: "text-emerald-600" },
  partly: { label: "Partly", icon: CircleDashed, pill: "bg-amber-50 text-amber-800 ring-amber-200", dot: "text-amber-600" },
  missing: { label: "Missing", icon: CircleX, pill: "bg-rose-50 text-rose-700 ring-rose-200", dot: "text-rose-600" },
  unknown: { label: "Can’t assess", icon: CircleHelp, pill: "bg-slate-100 text-slate-600 ring-slate-200", dot: "text-slate-400" },
};

export function StatusPill({ status, count, className }: { status: Status; count?: number; className?: string }) {
  const m = STATUS_META[status];
  const Icon = m.icon;
  return (
    <span className={clsx("inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset", m.pill, className)}>
      <Icon className="size-3" /> {count !== undefined && `${count} `}
      {m.label}
    </span>
  );
}

export const scoreTone = (score: number) => (score >= 80 ? "#059669" : score >= 60 ? "#0891b2" : score >= 35 ? "#d97706" : "#e11d48");
export const scoreWord = (score: number) => (score >= 80 ? "Strong" : score >= 60 ? "Close" : score >= 35 ? "Building" : "Early");
