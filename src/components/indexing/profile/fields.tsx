"use client";

import clsx from "clsx";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Check } from "lucide-react";
import { Card, Field, inputClass } from "@/components/ui/primitives";

export function Section({ id, icon: Icon, title, text, children }: { id: string; icon: LucideIcon; title: string; text: string; children: ReactNode }) {
  return (
    <Card id={id} className="scroll-mt-24 p-5 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-aqua-50 text-aqua-700 ring-1 ring-aqua-100">
          <Icon className="size-4" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">{text}</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </Card>
  );
}

export function Text({ label, value, onChange, placeholder, hint, wide, type = "text", disabled }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; hint?: string; wide?: boolean; type?: string; disabled?: boolean }) {
  const bad = type === "url" && value && !/^https?:\/\/\S+$/.test(value);
  return (
    <Field label={label} hint={hint} error={bad ? "Use a full address starting with https://" : undefined} className={wide ? "sm:col-span-2" : undefined}>
      <input type={type === "url" ? "url" : type} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} placeholder={placeholder ?? (type === "url" ? "https://" : undefined)} className={inputClass} />
    </Field>
  );
}

export function Select({ label, value, onChange, options, hint, disabled }: { label: string; value: string; onChange: (v: string) => void; options: Record<string, string>; hint?: string; disabled?: boolean }) {
  return (
    <Field label={label} hint={hint}>
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        <option value="">Not set</option>
        {Object.entries(options).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function Toggle({ label, text, checked, onChange, disabled }: { label: string; text?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className={clsx("flex cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 transition sm:col-span-2", checked ? "bg-aqua-50/60 ring-aqua-200" : "ring-slate-200 hover:bg-slate-50", disabled && "pointer-events-none opacity-60")}>
      <input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className={clsx("mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition peer-focus-visible:ring-2 peer-focus-visible:ring-aqua-400", checked ? "bg-aqua-600" : "bg-slate-300")}>
        <span className={clsx("size-4 rounded-full bg-white shadow transition", checked && "translate-x-4")} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-slate-800">{label}</span>
        {text && <span className="block text-xs text-slate-500">{text}</span>}
      </span>
    </label>
  );
}

export function MultiChips({ label, options, value, onChange, disabled }: { label: string; options: readonly string[]; value: string[]; onChange: (v: string[]) => void; disabled?: boolean }) {
  const toggle = (o: string) => onChange(value.includes(o) ? value.filter((v) => v !== o) : [...value, o]);
  return (
    <div className="sm:col-span-2">
      <p className="mb-1.5 text-[13px] font-medium text-slate-700">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o);
          return (
            <button key={o} type="button" disabled={disabled} aria-pressed={on} onClick={() => toggle(o)} className={clsx("inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition", on ? "bg-aqua-600 text-white ring-aqua-600" : "bg-white text-slate-600 ring-slate-200 hover:ring-slate-300")}>
              {on && <Check className="size-3" />} {o}
            </button>
          );
        })}
      </div>
    </div>
  );
}
