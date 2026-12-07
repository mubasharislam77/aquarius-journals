"use client";

import { useEffect, useEffectEvent } from "react";
import { CheckCircle2, Undo2, X } from "lucide-react";

export function UndoToast({ label, onUndo, onDismiss }: { label: string; onUndo: () => void; onDismiss: () => void }) {
  const dismiss = useEffectEvent(onDismiss);
  useEffect(() => {
    const t = setTimeout(() => dismiss(), 15000);
    return () => clearTimeout(t);
  }, [label]);
  return (
    <div role="status" className="aq-hero fixed inset-x-3 bottom-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-navy-900 px-4 py-3 font-sans text-sm text-white shadow-2xl aq-fade-up">
      <CheckCircle2 className="size-4 shrink-0 text-aqua-300" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <button onClick={onUndo} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20">
        <Undo2 className="size-3.5" /> Undo
      </button>
      <button onClick={onDismiss} aria-label="Dismiss" className="grid size-7 shrink-0 place-items-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white">
        <X className="size-4" />
      </button>
    </div>
  );
}
