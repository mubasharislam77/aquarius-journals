"use client";

import { useRef, useState, useTransition } from "react";
import { AlertTriangle, CheckCircle2, Download, Upload } from "lucide-react";
import { importSnapshot } from "@/app/actions/snapshot";
import { buildSnapshot, diffSnapshot, parseSnapshot, type Current, type DiffRow, type Snapshot } from "@/lib/snapshot";
import { Button } from "@/components/ui/primitives";
import { SnapshotDialog } from "@/components/article/SnapshotDialog";

const buildSnapshotPayload = (s: Snapshot) => ({ format: "aquarius.article-details", version: 1, ...s });

type Pending = { name: string; snapshot: Snapshot; rows: DiffRow[] };

function useSnapshot(articleId: string, current: Current, onApplied: (s: Snapshot) => void) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();

  const download = () => {
    const blob = new Blob([JSON.stringify(buildSnapshot(current), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = current.details.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "article";
    a.href = url;
    a.download = `${slug}-details.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const open = async (file: File | undefined) => {
    setMessage(null);
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setMessage({ ok: false, text: "Details files must be 2 MB or smaller." });
    let json: unknown;
    try {
      json = JSON.parse(await file.text());
    } catch {
      return setMessage({ ok: false, text: "That file isn’t valid JSON." });
    }
    const parsed = parseSnapshot(json);
    if (!parsed.ok) return setMessage({ ok: false, text: parsed.error });
    setError("");
    setPending({ name: file.name, snapshot: parsed.snapshot, rows: diffSnapshot(current, parsed.snapshot) });
  };

  const apply = () => {
    if (!pending) return;
    start(async () => {
      const result = await importSnapshot(articleId, buildSnapshotPayload(pending.snapshot));
      if (!result.ok) return setError(result.error);
      onApplied(pending.snapshot);
      setMessage({ ok: true, text: `Applied ${pending.rows.length} change${pending.rows.length === 1 ? "" : "s"} from ${pending.name}.` });
      setPending(null);
    });
  };

  return { pending, message, error, busy, download, open, apply, close: () => setPending(null) };
}

export function SnapshotBar({ articleId, current, onApplied }: { articleId: string; current: Current; onApplied: (s: Snapshot) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const s = useSnapshot(articleId, current, onApplied);
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <Button variant="secondary" size="sm" onClick={s.download} title="Download title, abstract, authors, declarations and publication data as JSON">
        <Download className="size-3.5" /> Export details
      </Button>
      <Button variant="secondary" size="sm" onClick={() => input.current?.click()} title="Load a details JSON file and review the changes">
        <Upload className="size-3.5" /> Import details
      </Button>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          void s.open(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {s.message && (
        <span className={`inline-flex min-w-0 items-center gap-1.5 text-xs ${s.message.ok ? "text-emerald-700" : "text-rose-700"}`}>
          {s.message.ok ? <CheckCircle2 className="size-3.5 shrink-0" /> : <AlertTriangle className="size-3.5 shrink-0" />}
          <span className="min-w-0 break-words">{s.message.text}</span>
        </span>
      )}
      {s.pending && <SnapshotDialog name={s.pending.name} rows={s.pending.rows} busy={s.busy} error={s.error} onApply={s.apply} onClose={s.close} />}
    </div>
  );
}
