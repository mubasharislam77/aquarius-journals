"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DatabaseBackup, Download, Loader2, Upload } from "lucide-react";
import { Card } from "@/components/ui/primitives";

export function BackupCard({ journalId }: { journalId: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const restore = async (file?: File) => {
    if (!file) return;
    if (!window.confirm(`Restore “${file.name}” into this journal? Its articles are added as new copies; nothing here is overwritten.`)) return;
    setBusy(true);
    setMessage(null);
    const form = new FormData();
    form.set("file", file);
    try {
      const res = await fetch(`/api/journals/${journalId}/backup`, { method: "POST", body: form });
      const data = (await res.json()) as { ok: boolean; restored?: number; skipped?: number; error?: string };
      setMessage(data.ok ? { ok: true, text: `Restored ${data.restored} article${data.restored === 1 ? "" : "s"}${data.skipped ? ` (${data.skipped} skipped as unreadable)` : ""}.` } : { ok: false, text: data.error ?? "Restore failed." });
      if (data.ok) router.refresh();
    } catch {
      setMessage({ ok: false, text: "Restore failed. Check your connection." });
    }
    setBusy(false);
    if (input.current) input.current.value = "";
  };
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4 flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-aqua-50 text-aqua-700 ring-1 ring-aqua-100">
          <DatabaseBackup className="size-4" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Backup and restore</h2>
          <p className="text-xs text-slate-500">One file with every article, figure and supplementary file. Keep it off-site, or move work between journals and installations.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={`/api/journals/${journalId}/backup`} className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50">
          <Download className="size-4" /> Download backup
        </a>
        <input ref={input} type="file" accept=".json,application/json" className="hidden" onChange={(e) => restore(e.target.files?.[0])} />
        <button type="button" onClick={() => input.current?.click()} disabled={busy} className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-aqua-800 ring-1 ring-aqua-200 hover:bg-aqua-50">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Restore from a backup
        </button>
      </div>
      {message && <p className={`mt-3 text-xs ${message.ok ? "text-emerald-700" : "text-rose-700"}`}>{message.text}</p>}
    </Card>
  );
}
