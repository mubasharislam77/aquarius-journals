"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AlertCircle, CheckCircle2, FileStack, FileText, Loader2, UploadCloud } from "lucide-react";
import { Card } from "@/components/ui/primitives";
import { BATCH_MAX_FILES, useBatchImport, type BatchItem, type BatchStage } from "@/components/issues/useBatchImport";

const STAGE: Record<BatchStage, string> = {
  queued: "Waiting",
  creating: "Creating article",
  reading: "Reading file",
  applying: "Applying structure",
  done: "Added to issue",
  error: "Failed",
};

const size = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

function Row({ item }: { item: BatchItem }) {
  const busy = item.stage === "creating" || item.stage === "reading" || item.stage === "applying";
  return (
    <li className="flex items-start gap-3 px-4 py-2.5">
      <span className={clsx("mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg ring-1", item.stage === "done" ? "bg-emerald-50 text-emerald-600 ring-emerald-200" : item.stage === "error" ? "bg-rose-50 text-rose-600 ring-rose-200" : "bg-slate-50 text-slate-500 ring-slate-200")}>
        {busy ? <Loader2 className="size-3.5 animate-spin" /> : item.stage === "done" ? <CheckCircle2 className="size-3.5" /> : item.stage === "error" ? <AlertCircle className="size-3.5" /> : <FileText className="size-3.5" />}
      </span>
      <div className="min-w-0 flex-1">
        {item.stage === "done" && item.articleId ? (
          <Link href={`/articles/${item.articleId}/details`} className="block truncate text-[13px] font-medium text-slate-800 hover:text-aqua-800">
            {item.title || item.name}
          </Link>
        ) : (
          <div className="truncate text-[13px] font-medium text-slate-800">{item.name}</div>
        )}
        <div className={clsx("text-[11px]", item.stage === "error" ? "text-rose-600" : "text-slate-500")}>
          {item.stage === "error" ? item.error : [STAGE[item.stage], item.detail || size(item.size)].join(" · ")}
        </div>
      </div>
    </li>
  );
}

export function BatchImport({ issueId, onImported }: { issueId: string; onImported: (articleId: string, pages: number) => void }) {
  const b = useBatchImport(issueId, onImported);
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const finished = b.items.filter((i) => i.stage === "done" || i.stage === "error").length;
  const ok = b.items.filter((i) => i.stage === "done").length;
  const failed = b.items.filter((i) => i.stage === "error").length;
  const pct = b.items.length ? Math.round((finished / b.items.length) * 100) : 0;

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-aqua-50/80 via-white to-white p-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-aqua-500 to-aqua-700 text-white shadow-sm">
          <FileStack className="size-4" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">Batch import manuscripts</h2>
          <p className="text-xs text-slate-500">Each file becomes a new article in this issue.</p>
        </div>
      </div>
      <div className="p-4">
        <button
          type="button"
          disabled={b.running}
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            void b.start([...e.dataTransfer.files]);
          }}
          className={clsx("flex w-full flex-col items-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition disabled:cursor-wait disabled:opacity-60", over ? "border-aqua-400 bg-aqua-50" : "border-slate-200 hover:border-aqua-300 hover:bg-slate-50")}
        >
          <UploadCloud className={clsx("size-7", over ? "text-aqua-600" : "text-slate-400")} />
          <span className="mt-2 text-sm font-medium text-slate-800">{b.running ? "Importing…" : "Drop manuscripts or click to choose"}</span>
          <span className="mt-0.5 text-xs text-slate-500">.docx, .pdf, .md or .txt · up to {BATCH_MAX_FILES} files, 25 MB each</span>
        </button>
        <input
          ref={input}
          type="file"
          multiple
          accept=".docx,.pdf,.md,.markdown,.txt"
          className="hidden"
          onChange={(e) => {
            void b.start([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
        {b.notice && <p className="mt-2 text-xs font-medium text-amber-700">{b.notice}</p>}
      </div>
      {b.items.length > 0 && (
        <div className="border-t border-slate-100">
          <div className="flex items-center justify-between gap-3 px-4 pt-3 text-xs">
            <span className="font-medium text-slate-700">
              {finished}/{b.items.length} processed{ok > 0 && <span className="text-emerald-700"> · {ok} added</span>}
              {failed > 0 && <span className="text-rose-600"> · {failed} failed</span>}
            </span>
            {!b.running && (
              <button type="button" onClick={b.clear} className="font-medium text-aqua-700 hover:text-aqua-900">
                Clear
              </button>
            )}
          </div>
          <div className="mx-4 mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-gradient-to-r from-aqua-500 to-aqua-700 transition-all" style={{ width: `${pct}%` }} />
          </div>
          <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto py-1">
            {b.items.map((item) => (
              <Row key={item.key} item={item} />
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
