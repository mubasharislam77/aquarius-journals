"use client";

import clsx from "clsx";
import { GALLEY_TEMPLATES, type GalleyTemplate } from "@/lib/types";

function Thumb({ kind, accent }: { kind: GalleyTemplate; accent: string }) {
  const classic = kind === "classic";
  return (
    <div className={clsx("h-28 rounded-lg bg-white p-3 ring-1 ring-slate-200", classic ? "font-serif" : "")}>
      <div className={clsx("mb-2 h-1.5 rounded", classic ? "mx-auto w-3/4 bg-slate-800" : "")} style={classic ? undefined : { background: accent }} />
      <div className={clsx("h-2 rounded bg-slate-800", classic ? "mx-auto w-2/3" : "w-4/5")} />
      <div className={clsx("mt-1 h-1.5 rounded bg-slate-300", classic ? "mx-auto w-1/2" : "w-1/2")} />
      <div className={clsx("mt-2.5 space-y-1", classic ? "px-3" : "border-l-2 pl-2")} style={classic ? undefined : { borderColor: accent }}>
        <div className="h-1 rounded bg-slate-200" />
        <div className="h-1 rounded bg-slate-200" />
        <div className="h-1 w-3/4 rounded bg-slate-200" />
      </div>
      <div className={clsx("mt-2.5 h-1.5 w-1/3 rounded", classic ? "bg-slate-700" : "")} style={classic ? undefined : { background: accent }} />
    </div>
  );
}

export function TemplatePicker({ value, onChange, accent }: { value: GalleyTemplate; onChange: (v: GalleyTemplate) => void; accent: string }) {
  const notes: Record<GalleyTemplate, string> = { scholarly: "Modern sans headings, coloured accents and an article-info panel.", classic: "Traditional serif typesetting, centred title and ruled tables." };
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {(Object.keys(GALLEY_TEMPLATES) as GalleyTemplate[]).map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => onChange(k)}
          aria-pressed={value === k}
          className={clsx("rounded-2xl p-3 text-left ring-1 transition", value === k ? "bg-aqua-50/60 ring-2 ring-aqua-500" : "bg-slate-50 ring-slate-200 hover:ring-slate-300")}
        >
          <Thumb kind={k} accent={accent} />
          <div className="mt-2.5 text-sm font-semibold text-slate-900">{GALLEY_TEMPLATES[k]}</div>
          <div className="text-xs text-slate-500">{notes[k]}</div>
        </button>
      ))}
    </div>
  );
}
