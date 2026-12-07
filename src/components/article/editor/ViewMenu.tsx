"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { ListOrdered, Minus, Plus, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { ZOOM_MAX, ZOOM_MIN, useViewPrefs, type ViewPrefs } from "@/components/article/editor/useViewPrefs";

type Prefs = ReturnType<typeof useViewPrefs>;

function Segment<K extends string>({ label, value, options, onChange }: { label: string; value: K; options: [K, string, string?][]; onChange: (v: K) => void }) {
  return (
    <div>
      <div className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">{label}</div>
      <div className="grid gap-1 rounded-xl bg-slate-100 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map(([key, text, cls]) => (
          <button
            key={key}
            type="button"
            aria-pressed={value === key}
            onClick={() => onChange(key)}
            className={clsx("rounded-lg px-2 py-1.5 text-xs font-medium transition", cls, value === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800")}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function ViewPanel({ view, onClose }: { view: Prefs; onClose: () => void }) {
  const { prefs, set, reset } = view;
  return (
    <div
      role="dialog"
      aria-label="View settings"
      className="absolute top-full left-0 z-50 mt-2 w-[min(20rem,calc(100vw-1.5rem))] space-y-4 rounded-2xl bg-white p-4 font-sans shadow-2xl ring-1 ring-slate-200 aq-fade-up sm:right-0 sm:left-auto"
    >
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-aqua-400 to-indigo-500 text-white">
            <SlidersHorizontal className="size-3.5" />
          </span>
          View
        </span>
        <button type="button" onClick={onClose} className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Close">
          <X className="size-4" />
        </button>
      </div>
      <div>
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          Zoom <span className="font-mono text-slate-600 normal-case">{prefs.zoom}%</span>
        </div>
        <input type="range" min={ZOOM_MIN} max={ZOOM_MAX} step={5} value={prefs.zoom} onChange={(e) => set({ zoom: Number(e.target.value) })} className="w-full accent-aqua-600" aria-label="Zoom" />
      </div>
      <Segment<ViewPrefs["width"]> label="Reading width" value={prefs.width} onChange={(width) => set({ width })} options={[["narrow", "Narrow"], ["normal", "Normal"], ["wide", "Wide"]]} />
      <Segment<ViewPrefs["font"]> label="Body font" value={prefs.font} onChange={(font) => set({ font })} options={[["serif", "Serif", "font-serif text-sm"], ["sans", "Sans", "font-sans text-sm"]]} />
      <Segment<ViewPrefs["spacing"]> label="Line spacing" value={prefs.spacing} onChange={(spacing) => set({ spacing })} options={[["compact", "1.5"], ["normal", "1.75"], ["relaxed", "2.0"]]} />
      <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-400">
        <span>Only changes how you see the text.</span>
        <button type="button" onClick={reset} className="inline-flex items-center gap-1 font-medium text-aqua-700 hover:text-aqua-800">
          <RotateCcw className="size-3" /> Reset
        </button>
      </div>
    </div>
  );
}

export function ViewMenu({ view, onRenumber }: { view: Prefs; onRenumber: () => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const { prefs, set } = view;
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const btn = "grid size-9 shrink-0 place-items-center rounded-lg text-slate-600 sm:size-8 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40";
  return (
    <div ref={root} className="relative flex items-center gap-0.5 rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
      <button type="button" className={btn} title="Zoom out" aria-label="Zoom out" disabled={prefs.zoom <= ZOOM_MIN} onClick={() => set({ zoom: prefs.zoom - 10 })}>
        <Minus className="size-4" />
      </button>
      <button type="button" onClick={() => set({ zoom: 100 })} title="Reset zoom" className="h-9 min-w-12 rounded-lg px-1 font-mono text-xs text-slate-600 tabular-nums hover:bg-slate-100 sm:h-8">
        {prefs.zoom}%
      </button>
      <button type="button" className={btn} title="Zoom in" aria-label="Zoom in" disabled={prefs.zoom >= ZOOM_MAX} onClick={() => set({ zoom: prefs.zoom + 10 })}>
        <Plus className="size-4" />
      </button>
      <span className="mx-1 h-5 w-px bg-slate-200" />
      <button type="button" className={clsx(btn, open && "bg-slate-100 text-slate-900")} title="View settings" aria-label="View settings" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <SlidersHorizontal className="size-4" />
      </button>
      <button type="button" className={btn} title="Renumber headings" aria-label="Renumber headings" onClick={onRenumber}>
        <ListOrdered className="size-4" />
      </button>
      {open && <ViewPanel view={view} onClose={() => setOpen(false)} />}
    </div>
  );
}
