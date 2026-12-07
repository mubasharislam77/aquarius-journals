"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { ArrowDown, ArrowUp, Download, File, FileArchive, FileAudio, FileImage, FileSpreadsheet, FileText, FileVideo, Loader2, Trash2, UploadCloud } from "lucide-react";
import type { SupplementDTO } from "@/lib/types";
import { deleteSupplement, reorderSupplements, updateSupplement } from "@/app/actions/supplements";
import { Card, inputClass } from "@/components/ui/primitives";

function iconFor(s: SupplementDTO) {
  const n = s.name.toLowerCase();
  if (/\.(xlsx?|csv|tsv|sav|dta|ods)$/.test(n)) return { Icon: FileSpreadsheet, tint: "from-emerald-400 to-emerald-600" };
  if (/\.(zip|rar|7z|gz|tar)$/.test(n)) return { Icon: FileArchive, tint: "from-amber-400 to-orange-500" };
  if (s.contentType.startsWith("image/")) return { Icon: FileImage, tint: "from-pink-400 to-rose-500" };
  if (s.contentType.startsWith("video/")) return { Icon: FileVideo, tint: "from-violet-400 to-indigo-500" };
  if (s.contentType.startsWith("audio/")) return { Icon: FileAudio, tint: "from-sky-400 to-blue-500" };
  if (/\.(pdf|docx?|odt|txt|md|rtf)$/.test(n)) return { Icon: FileText, tint: "from-aqua-400 to-aqua-600" };
  return { Icon: File, tint: "from-slate-400 to-slate-600" };
}

const size = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

function Item({ s, index, total, onMove, onDelete }: { s: SupplementDTO; index: number; total: number; onMove: (d: -1 | 1) => void; onDelete: () => void }) {
  const [label, setLabel] = useState(s.label);
  const [caption, setCaption] = useState(s.caption);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(async () => {
      setState("saving");
      const r = await updateSupplement(s.id, { label, caption });
      setState(r.ok ? "saved" : "error");
    }, 700);
    return () => clearTimeout(t);
  }, [label, caption, s.id]);
  const { Icon, tint } = iconFor(s);
  return (
    <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
      <span className={clsx("grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-sm", tint)}>
        <Icon className="size-6" />
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
          <span className="truncate font-medium text-slate-700">{s.name}</span>
          <span>· {size(s.size)}</span>
          {state === "saving" && <span className="text-aqua-700">Saving…</span>}
          {state === "saved" && <span className="text-emerald-600">Saved</span>}
          {state === "error" && <span className="text-rose-600">Couldn’t save</span>}
        </div>
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label, e.g. Supplementary Table S1" className={inputClass} aria-label="Label" />
        <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={2} placeholder="What readers will find in this file" className={inputClass} aria-label="Caption" />
      </div>
      <div className="flex shrink-0 gap-1 sm:flex-col">
        <a href={`/api/supplements/${s.id}`} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Download">
          <Download className="size-4" />
        </a>
        <button onClick={() => onMove(-1)} disabled={index === 0} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label="Move up">
          <ArrowUp className="size-4" />
        </button>
        <button onClick={() => onMove(1)} disabled={index === total - 1} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label="Move down">
          <ArrowDown className="size-4" />
        </button>
        <button onClick={onDelete} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600" aria-label="Delete">
          <Trash2 className="size-4" />
        </button>
      </div>
    </Card>
  );
}

export function SupplementsManager({ articleId, initial }: { articleId: string; initial: SupplementDTO[] }) {
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const upload = async (files: FileList | File[] | null) => {
    if (!files || !files.length) return;
    setBusy(true);
    setError("");
    const form = new FormData();
    for (const f of Array.from(files)) form.append("file", f);
    try {
      const res = await fetch(`/api/articles/${articleId}/supplements`, { method: "POST", body: form });
      const data = (await res.json()) as { ok: boolean; supplements?: SupplementDTO[]; error?: string };
      if (data.ok && data.supplements) setItems((prev) => [...prev, ...data.supplements!]);
      else setError(data.error ?? "Upload failed.");
    } catch {
      setError("Upload failed. Check your connection.");
    }
    setBusy(false);
  };
  const move = (i: number, d: -1 | 1) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setItems(next);
    void reorderSupplements(articleId, next.map((s) => s.id));
  };
  const remove = async (id: string) => {
    if (!window.confirm("Delete this file? This can’t be undone.")) return;
    const r = await deleteSupplement(id);
    if (r.ok) setItems((prev) => prev.filter((s) => s.id !== id));
    else setError(r.error);
  };

  return (
    <div className="space-y-5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void upload(e.dataTransfer.files);
        }}
        onClick={() => !busy && input.current?.click()}
        className={clsx("flex cursor-pointer flex-col items-center rounded-3xl border-2 border-dashed px-6 py-10 text-center transition", dragging ? "border-aqua-500 bg-aqua-50" : "border-slate-300 bg-white hover:border-aqua-400 hover:bg-aqua-50/40")}
      >
        <input ref={input} type="file" multiple className="hidden" onChange={(e) => void upload(e.target.files)} />
        <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-aqua-400 to-indigo-500 text-white shadow-lg shadow-aqua-500/20">
          {busy ? <Loader2 className="size-6 animate-spin" /> : <UploadCloud className="size-6" />}
        </span>
        <p className="mt-4 text-sm font-semibold text-slate-900">{busy ? "Uploading…" : "Drop data sets, questionnaires, appendices or media"}</p>
        <p className="mt-1 text-xs text-slate-500">Several files at once · up to 25 MB each · 50 files per article</p>
      </div>
      {error && <p className="rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200">{error}</p>}
      {items.length > 0 ? (
        <div className="space-y-3">
          {items.map((s, i) => (
            <Item key={s.id} s={s} index={i} total={items.length} onMove={(d) => move(i, d)} onDelete={() => remove(s.id)} />
          ))}
        </div>
      ) : (
        <p className="text-center text-sm text-slate-400">No supplementary files. This step is optional.</p>
      )}
    </div>
  );
}
