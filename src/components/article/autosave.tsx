"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AlertCircle, Check, Cloud, Loader2 } from "lucide-react";
import type { ActionResult } from "@/app/actions/access";

export type SaveStatus = "saved" | "dirty" | "saving" | "error";

export function useAutosave<T>(value: T, save: (value: T) => Promise<ActionResult>, delay = 900) {
  const [saved, setSaved] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const persist = useEffectEvent((next: T) => {
    queue.current = queue.current.then(async () => {
      setSaving(true);
      const result = await save(next);
      setSaving(false);
      if (result.ok) {
        setSaved(next);
        setError("");
      } else {
        setError(result.error);
      }
    });
  });

  useEffect(() => {
    if (value === saved) return;
    const timer = setTimeout(() => persist(value), delay);
    return () => clearTimeout(timer);
  }, [value, saved, delay]);

  const dirty = value !== saved;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const status: SaveStatus = error ? "error" : saving ? "saving" : dirty ? "dirty" : "saved";
  return { status, error };
}

export function SaveIndicator({ status, error }: { status: SaveStatus; error?: string }) {
  const map = {
    saved: { icon: <Check className="size-3.5" />, text: "All changes saved", cls: "text-emerald-700 bg-emerald-50 ring-emerald-200" },
    dirty: { icon: <Cloud className="size-3.5" />, text: "Unsaved changes", cls: "text-slate-600 bg-slate-50 ring-slate-200" },
    saving: { icon: <Loader2 className="size-3.5 animate-spin" />, text: "Saving…", cls: "text-aqua-800 bg-aqua-50 ring-aqua-200" },
    error: { icon: <AlertCircle className="size-3.5" />, text: error || "Couldn’t save", cls: "text-rose-700 bg-rose-50 ring-rose-200" },
  }[status];
  return (
    <span className={`inline-flex max-w-xs items-center gap-1.5 truncate rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${map.cls}`} role="status" aria-live="polite">
      {map.icon}
      <span className="truncate">{map.text}</span>
    </span>
  );
}
