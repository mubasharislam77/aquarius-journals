"use client";

import clsx from "clsx";
import { AlertTriangle, CheckCheck, Download, Keyboard, Loader2 } from "lucide-react";
import { BLOCK_ROLES, type Block, type BlockRole } from "@/lib/types";
import { Button, Card } from "@/components/ui/primitives";
import { ROLE_META } from "@/components/article/roles";

function downloadAudit(blocks: Block[], sourceName: string) {
  const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [["#", "role", "level", "kind", "text"], ...blocks.map((b, i) => [i + 1, b.role, b.role === "heading" ? b.level : "", b.kind ?? "", b.text])];
  const csv = "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `${(sourceName || "import").replace(/\.[^.]+$/, "")}-structure-audit.csv` });
  a.click();
  URL.revokeObjectURL(url);
}

export function ReviewSidebar({
  blocks,
  counts,
  warnings,
  sourceName,
  applying,
  applyError,
  onApply,
}: {
  blocks: Block[];
  counts: Record<BlockRole, number>;
  warnings: string[];
  sourceName: string;
  applying: boolean;
  applyError: string;
  onApply: () => void;
}) {
  const fills = [
    ["Title", counts.title],
    ["Authors", counts.author],
    ["Abstract", counts.abstract],
    ["Body blocks", (counts.heading ?? 0) + (counts.paragraph ?? 0) + (counts.list ?? 0) + (counts.table ?? 0) + (counts.image ?? 0) + (counts.equation ?? 0)],
    ["Declarations", counts.declaration],
    ["References", counts.reference],
  ] as const;
  return (
    <aside className="space-y-4 xl:sticky xl:top-[4.5rem] xl:self-start">
      <Card className="p-4">
        <h3 className="text-sm font-semibold text-slate-900">Apply to article</h3>
        <ul className="mt-3 space-y-1 text-[13px]">
          {fills.map(([label, n]) => (
            <li key={label} className="flex items-center justify-between">
              <span className={n ? "text-slate-600" : "text-slate-400"}>{label}</span>
              <span className={clsx("font-medium tabular-nums", n ? "text-slate-900" : "text-slate-300")}>{n ? n : "kept"}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs leading-relaxed text-slate-500">The body is replaced. Other fields are filled only where blocks were found; declarations fill only empty statements.</p>
        <Button className="mt-3 w-full" disabled={applying} onClick={onApply}>
          {applying ? <Loader2 className="size-4 animate-spin" /> : <CheckCheck className="size-4" />} Apply to article
        </Button>
        {applyError && <p className="mt-2 text-xs text-rose-600">{applyError}</p>}
        {!counts.title && <p className="mt-3 rounded-lg bg-amber-50 px-2.5 py-2 text-xs text-amber-800">No title found. Select the title block and press T.</p>}
      </Card>
      {warnings.length > 0 && (
        <Card className="p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-800">
            <AlertTriangle className="size-4" /> Import notes
          </h3>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600">
            {warnings.map((w) => (
              <li key={w} className="rounded-lg bg-amber-50/60 px-2.5 py-1.5">{w}</li>
            ))}
          </ul>
        </Card>
      )}
      <Card className="p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Keyboard className="size-4 text-slate-400" /> Shortcuts
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">Click to select, Shift-click for a range, Ctrl-click to add. Then press a key:</p>
        <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-600">
          {BLOCK_ROLES.map((r) => (
            <span key={r} className="flex items-center gap-1.5">
              <kbd className="grid size-5 place-items-center rounded bg-slate-100 font-mono text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200">{ROLE_META[r].key.toUpperCase()}</kbd>
              {ROLE_META[r].label}
              {counts[r] ? <span className="ml-auto tabular-nums text-slate-400">{counts[r]}</span> : null}
            </span>
          ))}
          <span className="col-span-2 mt-1 flex items-center gap-1.5">
            <kbd className="rounded bg-slate-100 px-1 font-mono text-[10px] font-semibold ring-1 ring-slate-200">1 2 3</kbd> Heading level
          </span>
        </div>
        <button onClick={() => downloadAudit(blocks, sourceName)} className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-aqua-700 hover:text-aqua-900">
          <Download className="size-3.5" /> Download structure audit (CSV)
        </button>
      </Card>
    </aside>
  );
}
