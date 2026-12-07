"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { AlertTriangle, CheckCircle2, ClipboardPaste, FileText, Loader2, UploadCloud } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";

type Result = { ok: true; blocks: number; images: number; equations: number; footnotes: number; filled?: string[]; warnings: string[] } | { ok: false; error: string };

const FORMATS = [
  { ext: "DOCX", note: "Headings, tables, images, lists, equations, footnotes" },
  { ext: "PDF", note: "Text-based PDFs: paragraphs, headings, simple tables, footnotes" },
  { ext: "JATS XML", note: "JATS 1.1–1.3: body, equations, footnotes, plus front matter, declarations and references filled in directly" },
  { ext: "Markdown", note: "# headings, lists, tables" },
  { ext: "TXT", note: "Paragraphs separated by blank lines" },
];

export function ImportPanel({ articleId, hasContent, lastImport }: { articleId: string; hasContent: boolean; lastImport: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"file" | "paste">("file");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  async function send(form: FormData, xml = false) {
    const note = xml
      ? "Importing JATS XML fills the title, abstract, authors, publication data, declarations and references straight away, and replaces the blocks waiting for review. Continue?"
      : "Importing replaces the blocks waiting for review. The article itself only changes when you apply the review. Continue?";
    if ((hasContent || xml) && !window.confirm(note)) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch(`/api/articles/${articleId}/import`, { method: "POST", body: form });
      const data = (await res.json()) as Result;
      setResult(data);
      if (data.ok) setTimeout(() => router.push(`/articles/${articleId}/review`), data.warnings.length || data.filled?.length ? 2200 : 700);
    } catch {
      setResult({ ok: false, error: "Upload failed. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  function uploadFile(file: File | undefined) {
    if (!file) return;
    const form = new FormData();
    form.set("file", file);
    void send(form, /\.xml$/i.test(file.name));
  }

  return (
    <div className="space-y-5">
      <div className="inline-flex rounded-xl bg-slate-100 p-1">
        {(
          [
            ["file", "Upload file", UploadCloud],
            ["paste", "Paste text", ClipboardPaste],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setMode(key)}
            className={clsx("inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition", mode === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800")}
          >
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>

      {mode === "file" ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            uploadFile(e.dataTransfer.files[0]);
          }}
          onClick={() => !busy && input.current?.click()}
          className={clsx(
            "relative flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-16 text-center transition",
            dragging ? "border-aqua-500 bg-aqua-50" : "border-slate-300 bg-white hover:border-aqua-400 hover:bg-aqua-50/40",
          )}
        >
          <input ref={input} type="file" accept=".docx,.pdf,.xml,.md,.markdown,.txt" className="hidden" onChange={(e) => uploadFile(e.target.files?.[0])} />
          <div className="grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-aqua-400 to-indigo-500 text-white shadow-lg shadow-aqua-500/20">
            {busy ? <Loader2 className="size-7 animate-spin" /> : <UploadCloud className="size-7" />}
          </div>
          <p className="mt-5 text-base font-semibold text-slate-900">{busy ? "Reading your manuscript…" : "Drop the manuscript here"}</p>
          <p className="mt-1 text-sm text-slate-500">or click to choose a file · up to 25 MB</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {FORMATS.map((f) => (
              <span key={f.ext} title={f.note} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                {f.ext}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <Card className="p-4">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={14}
            placeholder={"Paste the full manuscript: title, authors, abstract, sections and references.\nMarkdown headings (# Introduction) are recognised."}
            className="w-full resize-y rounded-xl border-0 bg-slate-50 p-4 font-mono text-[13px] leading-relaxed text-slate-800 ring-1 ring-slate-200 focus:ring-2 focus:ring-aqua-500 focus:outline-none"
          />
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-slate-400">{text.length.toLocaleString()} characters</span>
            <Button
              disabled={busy || !text.trim()}
              onClick={() => {
                const form = new FormData();
                form.set("text", text);
                void send(form, /^\s*(<\?xml[^>]*>\s*)?(<!DOCTYPE[^>]*>\s*)?<article[\s>]/.test(text));
              }}
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />} Import text
            </Button>
          </div>
        </Card>
      )}

      {result && !result.ok && (
        <div className="flex items-start gap-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-800 ring-1 ring-rose-200">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {result.error}
        </div>
      )}
      {result?.ok && (
        <div className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="size-4" /> Found {[`${result.blocks} blocks`, result.images && `${result.images} images`, result.equations && `${result.equations} equations`, result.footnotes && `${result.footnotes} footnotes`].filter(Boolean).join(", ")}. Opening the review…
          </div>
          {!!result.filled?.length && <p className="mt-1.5 pl-6 text-xs text-emerald-700">Filled in from the XML: {result.filled.join(", ")}.</p>}
          {result.warnings.length > 0 && (
            <ul className="mt-2 list-disc pl-6 text-xs text-amber-800">
              {result.warnings.slice(0, 5).map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {lastImport && <p className="text-xs text-slate-500">Last import: {lastImport}</p>}
    </div>
  );
}
