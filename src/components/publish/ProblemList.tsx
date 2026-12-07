import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import type { Problem } from "@/lib/export/ojs-types";

export function ProblemList({ problems, okText }: { problems: Problem[]; okText: string }) {
  if (!problems.length) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-[13px] font-medium text-emerald-700 ring-1 ring-emerald-200">
        <CheckCircle2 className="size-4 shrink-0" /> {okText}
      </p>
    );
  }
  const sorted = [...problems].sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "error" ? -1 : 1));
  return (
    <ul className="space-y-1.5">
      {sorted.map((p, i) => (
        <li key={i} className={`flex gap-2 rounded-xl px-3 py-2 text-[13px] ring-1 ${p.severity === "error" ? "bg-rose-50 text-rose-800 ring-rose-200" : "bg-amber-50 text-amber-900 ring-amber-200"}`}>
          {p.severity === "error" ? <XCircle className="mt-0.5 size-4 shrink-0" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0" />}
          <span className="min-w-0 break-words">
            {p.where && <span className="font-semibold">{p.where}: </span>}
            {p.message}
          </span>
        </li>
      ))}
    </ul>
  );
}
