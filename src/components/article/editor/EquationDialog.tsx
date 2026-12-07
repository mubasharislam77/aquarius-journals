"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Loader2, Sigma, Trash2, X } from "lucide-react";
import { previewLatex } from "@/app/actions/articles";
import { Button } from "@/components/ui/primitives";
import { Portal } from "@/components/article/editor/Portal";

export type EquationDraft = { id: string; latex: string; display: boolean; mathml: string };

const SNIPPETS: [string, string][] = [
  ["a/b", "\\frac{a}{b}"],
  ["x²", "x^{2}"],
  ["xᵢ", "x_{i}"],
  ["√", "\\sqrt{x}"],
  ["∑", "\\sum_{i=1}^{n}"],
  ["∫", "\\int_{a}^{b}"],
  ["lim", "\\lim_{x \\to \\infty}"],
  ["x̄", "\\bar{x}"],
  ["≤", "\\le"],
  ["≥", "\\ge"],
  ["±", "\\pm"],
  ["×", "\\times"],
  ["α", "\\alpha"],
  ["β", "\\beta"],
  ["σ", "\\sigma"],
  ["μ", "\\mu"],
  ["χ²", "\\chi^{2}"],
  ["( )", "\\left( x \\right)"],
  ["matrix", "\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}"],
];

export function EquationDialog({ initial, onSave, onRemove, onClose }: { initial: EquationDraft; onSave: (eq: EquationDraft) => void; onRemove?: () => void; onClose: () => void }) {
  const [latex, setLatex] = useState(initial.latex);
  const [display, setDisplay] = useState(initial.display);
  const [preview, setPreview] = useState({ mathml: initial.mathml, error: "" });
  const [busy, setBusy] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!latex.trim()) return;
    const t = setTimeout(async () => {
      setBusy(true);
      setPreview(await previewLatex(latex, display));
      setBusy(false);
    }, 250);
    return () => clearTimeout(t);
  }, [latex, display]);

  useEffect(() => {
    area.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const insert = (snippet: string) => {
    const el = area.current;
    if (!el) return setLatex((l) => l + snippet);
    const { selectionStart: a, selectionEnd: b } = el;
    const next = latex.slice(0, a) + snippet + latex.slice(b);
    setLatex(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a + snippet.length, a + snippet.length);
    });
  };

  const imported = !initial.latex && !!initial.mathml;
  const canSave = latex.trim() ? !!preview.mathml && !preview.error && !busy : imported;

  return (
    <Portal>
      <div className="fixed inset-0 z-50 grid place-items-center bg-navy-950/40 p-4 backdrop-blur-sm" onMouseDown={onClose}>
        <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-slate-200 aq-fade-up" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Equation">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Sigma className="size-5 text-aqua-600" /> Equation
            </h2>
            <button onClick={onClose} className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Close">
              <X className="size-4" />
            </button>
          </div>
          <div className="mt-4 grid min-h-28 place-items-center overflow-x-auto rounded-2xl bg-slate-50 p-4 text-xl ring-1 ring-slate-200">
            {preview.error && latex.trim() ? (
              <p className="text-sm text-rose-600">{preview.error}</p>
            ) : (latex.trim() || imported) && preview.mathml ? (
              <div dangerouslySetInnerHTML={{ __html: preview.mathml }} />
            ) : (
              <p className="text-sm text-slate-400">Type LaTeX below to see the equation.</p>
            )}
          </div>
          {imported && <p className="mt-2 text-xs text-slate-500">Imported from Word. Leave LaTeX empty to keep it, or type LaTeX to replace it.</p>}
          <div className="mt-4 flex flex-wrap gap-1">
            {SNIPPETS.map(([label, tex]) => (
              <button key={label} onClick={() => insert(tex)} className="rounded-lg bg-slate-100 px-2 py-1 font-serif text-sm text-slate-700 hover:bg-aqua-100 hover:text-aqua-900">
                {label}
              </button>
            ))}
          </div>
          <textarea
            ref={area}
            value={latex}
            onChange={(e) => setLatex(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && canSave) onSave({ id: initial.id, latex, display, mathml: preview.mathml || initial.mathml });
            }}
            rows={3}
            spellCheck={false}
            placeholder="e.g. \frac{a+b}{2} = \sum_{i=1}^{n} x_i"
            className="mt-3 w-full rounded-xl border-0 bg-slate-900 p-3 font-mono text-sm text-aqua-100 placeholder:text-slate-500 focus:ring-2 focus:ring-aqua-500 focus:outline-none"
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-sm">
              {[
                [false, "Inline"],
                [true, "Display (own line, numbered)"],
              ].map(([value, label]) => (
                <button key={String(value)} onClick={() => setDisplay(value as boolean)} className={clsx("rounded-lg px-3 py-1.5 font-medium", display === value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500")}>
                  {label as string}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {busy && <Loader2 className="size-4 animate-spin text-slate-400" />}
              {onRemove && (
                <Button variant="ghost" onClick={onRemove}>
                  <Trash2 className="size-4" /> Remove
                </Button>
              )}
              <Button disabled={!canSave} onClick={() => onSave({ id: initial.id, latex, display, mathml: preview.mathml || initial.mathml })}>
                Save equation
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Portal>
  );
}
