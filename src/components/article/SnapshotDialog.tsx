"use client";

import { useEffect } from "react";
import { AlertTriangle, FileJson, Loader2, X } from "lucide-react";
import type { DiffRow } from "@/lib/snapshot";
import { Button } from "@/components/ui/primitives";
import { Portal } from "@/components/article/editor/Portal";

function Value({ text, tone }: { text: string; tone: "before" | "after" }) {
  if (!text) return <span className="text-xs text-slate-400 italic">empty</span>;
  return (
    <p className={`line-clamp-6 text-[13px] break-words whitespace-pre-line ${tone === "before" ? "text-slate-500 line-through decoration-rose-300" : "text-slate-900"}`}>{text}</p>
  );
}

export function SnapshotDialog({ name, rows, busy, error, onApply, onClose }: { name: string; rows: DiffRow[]; busy: boolean; error: string; onApply: () => void; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <Portal>
      <div className="fixed inset-0 z-50 grid place-items-center bg-navy-950/40 p-3 backdrop-blur-sm sm:p-4" onMouseDown={onClose}>
        <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-3xl bg-white p-5 shadow-2xl ring-1 ring-slate-200 aq-fade-up sm:p-6" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Import details">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-aqua-400 to-indigo-500 text-white shadow-lg shadow-aqua-500/20">
                <FileJson className="size-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900">Import details</h2>
                <p className="truncate text-xs text-slate-500">
                  {name} · {rows.length ? `${rows.length} field${rows.length === 1 ? "" : "s"} will change` : "Nothing differs from this article"}
                </p>
              </div>
            </div>
            <button onClick={onClose} className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Close">
              <X className="size-4" />
            </button>
          </div>

          <div className="mt-4 min-h-0 flex-1 space-y-2 overflow-y-auto">
            {rows.map((r) => (
              <div key={r.key} className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
                <div className="mb-2 text-xs font-semibold text-slate-700">{r.label}</div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="min-w-0 rounded-xl bg-white p-2.5 ring-1 ring-rose-100">
                    <div className="mb-1 text-[10px] font-semibold tracking-wider text-rose-500 uppercase">Now</div>
                    <Value text={r.before} tone="before" />
                  </div>
                  <div className="min-w-0 rounded-xl bg-white p-2.5 ring-1 ring-emerald-200">
                    <div className="mb-1 text-[10px] font-semibold tracking-wider text-emerald-600 uppercase">From file</div>
                    <Value text={r.after} tone="after" />
                  </div>
                </div>
              </div>
            ))}
            {!rows.length && <p className="rounded-2xl bg-slate-50 p-6 text-center text-sm text-slate-500 ring-1 ring-slate-200">The file matches this article already.</p>}
          </div>

          {error && (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800 ring-1 ring-rose-200">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {error}
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button disabled={busy || !rows.length} onClick={onApply}>
              {busy && <Loader2 className="size-4 animate-spin" />} Apply {rows.length || ""} change{rows.length === 1 ? "" : "s"}
            </Button>
          </div>
        </div>
      </div>
    </Portal>
  );
}
