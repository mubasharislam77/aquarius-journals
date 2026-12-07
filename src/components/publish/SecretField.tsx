"use client";

import { useState } from "react";
import { KeyRound, RotateCcw, Trash2 } from "lucide-react";
import { Field, inputClass } from "@/components/ui/primitives";

type Props = { label: string; name: string; clearName: string; saved: boolean; error?: string; hint?: string; placeholder?: string };

export function SecretField({ label, name, clearName, saved, error, hint, placeholder }: Props) {
  const ready = saved && !error;
  const [mode, setMode] = useState<"saved" | "replace" | "clear">(ready ? "saved" : "replace");
  const [was, setWas] = useState(ready);
  if (was !== ready) {
    setWas(ready);
    setMode(ready ? "saved" : "replace");
  }
  return (
    <Field label={label} hint={hint} error={error}>
      {mode === "saved" ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200">
          <KeyRound className="size-4 text-aqua-700" />
          <span className="text-sm font-medium text-slate-700">Saved ••••••••</span>
          <span className="ml-auto flex gap-1">
            <button type="button" onClick={() => setMode("replace")} className="rounded-lg px-2 py-1 text-xs font-medium text-aqua-700 hover:bg-aqua-50">
              Replace
            </button>
            <button type="button" onClick={() => setMode("clear")} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50">
              <Trash2 className="size-3" /> Clear
            </button>
          </span>
        </div>
      ) : mode === "clear" ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200">
          <input type="hidden" name={clearName} value="1" />
          Will be removed when you save.
          <button type="button" onClick={() => setMode("saved")} className="ml-auto inline-flex items-center gap-1 text-xs font-medium hover:underline">
            <RotateCcw className="size-3" /> Undo
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input name={name} type="password" autoComplete="new-password" spellCheck={false} placeholder={placeholder} className={inputClass} />
          {saved && !error && (
            <button type="button" onClick={() => setMode("saved")} className="shrink-0 rounded-xl px-3 text-xs font-medium text-slate-500 ring-1 ring-slate-200 hover:bg-slate-50">
              Keep saved
            </button>
          )}
        </div>
      )}
    </Field>
  );
}
