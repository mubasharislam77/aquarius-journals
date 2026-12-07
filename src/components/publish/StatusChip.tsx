import clsx from "clsx";
import { AlertTriangle, CheckCircle2, CircleDashed, Clock3, FileDown, Loader2, Send, XCircle } from "lucide-react";
import type { DepositView, PublicationView } from "@/lib/export/ojs-types";

type Status = DepositView["status"] | PublicationView["status"];

const LOOK: Record<Status, { label: string; cls: string; icon: typeof CheckCircle2 }> = {
  submitted: { label: "Submitted", cls: "bg-sky-50 text-sky-700 ring-sky-200", icon: Send },
  queued: { label: "Processing", cls: "bg-amber-50 text-amber-800 ring-amber-200", icon: Clock3 },
  completed: { label: "Registered", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200", icon: CheckCircle2 },
  warning: { label: "With warnings", cls: "bg-amber-50 text-amber-800 ring-amber-200", icon: AlertTriangle },
  failed: { label: "Failed", cls: "bg-rose-50 text-rose-700 ring-rose-200", icon: XCircle },
  error: { label: "Not sent", cls: "bg-rose-50 text-rose-700 ring-rose-200", icon: XCircle },
  packaged: { label: "Package downloaded", cls: "bg-slate-100 text-slate-700 ring-slate-200", icon: FileDown },
  sent: { label: "In OJS", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200", icon: CheckCircle2 },
  partial: { label: "Partly sent", cls: "bg-amber-50 text-amber-800 ring-amber-200", icon: AlertTriangle },
};

export function StatusChip({ status, busy, className }: { status: Status; busy?: boolean; className?: string }) {
  const look = LOOK[status] ?? { label: status, cls: "bg-slate-100 text-slate-700 ring-slate-200", icon: CircleDashed };
  const Icon = busy ? Loader2 : look.icon;
  return (
    <span className={clsx("inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ring-1 ring-inset", look.cls, className)}>
      <Icon className={clsx("size-3", busy && "animate-spin")} /> {look.label}
    </span>
  );
}

export function Pill({ tone, children }: { tone: "green" | "amber" | "slate" | "violet" | "rose"; children: React.ReactNode }) {
  const cls = {
    green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    amber: "bg-amber-50 text-amber-800 ring-amber-200",
    slate: "bg-slate-100 text-slate-600 ring-slate-200",
    violet: "bg-violet-50 text-violet-700 ring-violet-200",
    rose: "bg-rose-50 text-rose-700 ring-rose-200",
  }[tone];
  return <span className={clsx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ring-1 ring-inset", cls)}>{children}</span>;
}
