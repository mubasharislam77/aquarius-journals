"use client";

import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { ArrowRight, ListOrdered, X } from "lucide-react";
import type { BodyBlock } from "@/lib/types";
import { Badge, Button } from "@/components/ui/primitives";
import { Portal } from "@/components/article/editor/Portal";
import { detectNumbering, renumber, type HeadingStyle } from "@/components/article/editor/headingNumbers";

export function RenumberDialog({ body, onApply, onClose }: { body: BodyBlock[]; onApply: (next: BodyBlock[], label: string) => void; onClose: () => void }) {
  const detected = useMemo(() => detectNumbering(body), [body]);
  const [style, setStyle] = useState<HeadingStyle>("numbered");
  const [skipBackMatter, setSkip] = useState(true);
  const [trailingDot, setDot] = useState(detected.trailingDot);
  const result = useMemo(() => renumber(body, style, { skipBackMatter, trailingDot }), [body, style, skipBackMatter, trailingDot]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <Portal>
      <div className="fixed inset-0 z-50 grid place-items-center bg-navy-950/40 p-3 backdrop-blur-sm sm:p-4" onMouseDown={onClose}>
        <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-3xl bg-white p-5 shadow-2xl ring-1 ring-slate-200 aq-fade-up sm:p-6" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Renumber headings">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-aqua-400 to-indigo-500 text-white shadow-lg shadow-aqua-500/20">
                <ListOrdered className="size-5" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-slate-900">Renumber headings</h2>
                <p className="text-xs text-slate-500">
                  {detected.total ? `${detected.numbered} of ${detected.total} headings currently numbered.` : "There are no headings yet."}{" "}
                  <Badge tone={detected.style === "numbered" ? "aqua" : "slate"}>{detected.style === "numbered" ? "Numbered" : "Unnumbered"}</Badge>
                </p>
              </div>
            </div>
            <button onClick={onClose} className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Close">
              <X className="size-4" />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-sm">
              {(
                [
                  ["numbered", "Numbered (1, 1.1, 1.1.1)"],
                  ["unnumbered", "Unnumbered"],
                ] as const
              ).map(([key, label]) => (
                <button key={key} onClick={() => setStyle(key)} aria-pressed={style === key} className={clsx("rounded-lg px-3 py-1.5 font-medium", style === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500")}>
                  {label}
                </button>
              ))}
            </div>
            {style === "numbered" && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={skipBackMatter} onChange={(e) => setSkip(e.target.checked)} className="size-4 rounded text-aqua-600" /> Leave References, Acknowledgements… unnumbered
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={trailingDot} onChange={(e) => setDot(e.target.checked)} className="size-4 rounded text-aqua-600" /> “1.” for top level
                </label>
              </div>
            )}
          </div>

          <div className="mt-4 min-h-0 flex-1 overflow-y-auto rounded-2xl bg-slate-50 p-2 ring-1 ring-slate-200">
            {result.rows.map((r) => (
              <div key={r.id} className={clsx("grid grid-cols-1 items-center gap-1 rounded-lg px-2 py-1.5 text-[13px] sm:grid-cols-[minmax(0,1fr)_16px_minmax(0,1fr)] sm:gap-2", r.changed && "bg-white ring-1 ring-aqua-100")} style={{ paddingLeft: `${r.level * 10}px` }}>
                <span className={clsx("truncate", r.changed ? "text-slate-400 line-through decoration-slate-300" : "text-slate-600")}>{r.before}</span>
                <ArrowRight className={clsx("hidden size-3.5 sm:block", r.changed ? "text-aqua-600" : "text-slate-300")} />
                <span className={clsx("flex min-w-0 items-center gap-1.5", r.changed ? "font-medium text-slate-900" : "text-slate-500")}>
                  <span className="truncate">{r.after}</span>
                  {r.skipped && <Badge>kept</Badge>}
                </span>
              </div>
            ))}
            {!result.rows.length && <p className="p-4 text-center text-sm text-slate-400">Add headings with / or the H1–H3 tools first.</p>}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500">{result.changes ? `${result.changes} heading${result.changes === 1 ? "" : "s"} will change. You can undo this.` : "Nothing to change."}</span>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button disabled={!result.changes} onClick={() => onApply(result.body, style === "numbered" ? "Headings numbered" : "Heading numbers removed")}>
                Apply
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Portal>
  );
}
