"use client";

import { useState } from "react";
import { Columns2, Minus, Plus, Rows2 } from "lucide-react";

type Grid = { head: boolean; rows: string[][] };

export function parseTable(html: string): Grid {
  const rows = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => c[1].trim()));
  const width = Math.max(1, ...rows.map((r) => r.length));
  const filled = rows.length ? rows.map((r) => [...r, ...Array(width - r.length).fill("")]) : [["", ""], ["", ""]];
  return { head: /<th[\s>]/.test(html) || /<thead/.test(html), rows: filled };
}

export function tableHtml({ head, rows }: Grid) {
  const tr = (r: string[], tag: string) => `<tr>${r.map((c) => `<${tag}>${c}</${tag}>`).join("")}</tr>`;
  const [first, ...rest] = rows;
  if (head && first) return `<table><thead>${tr(first, "th")}</thead><tbody>${rest.map((r) => tr(r, "td")).join("")}</tbody></table>`;
  return `<table><tbody>${rows.map((r) => tr(r, "td")).join("")}</tbody></table>`;
}

export function emptyTable(rows = 3, cols = 3) {
  return tableHtml({ head: true, rows: Array.from({ length: rows }, () => Array(cols).fill("")) });
}

export function TableEditor({ html, onChange }: { html: string; onChange: (html: string) => void }) {
  const [grid, setGrid] = useState(() => parseTable(html));
  const update = (next: Grid) => {
    setGrid(next);
    onChange(tableHtml(next));
  };
  const cols = grid.rows[0]?.length ?? 0;
  const btn = "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50";
  return (
    <div className="font-sans">
      <div className="mb-2 flex flex-wrap gap-1.5">
        <button className={btn} onClick={() => update({ ...grid, rows: [...grid.rows, Array(cols).fill("")] })}>
          <Rows2 className="size-3.5" /> <Plus className="size-3" /> Row
        </button>
        <button className={btn} disabled={grid.rows.length <= 1} onClick={() => update({ ...grid, rows: grid.rows.slice(0, -1) })}>
          <Rows2 className="size-3.5" /> <Minus className="size-3" /> Row
        </button>
        <button className={btn} onClick={() => update({ ...grid, rows: grid.rows.map((r) => [...r, ""]) })}>
          <Columns2 className="size-3.5" /> <Plus className="size-3" /> Column
        </button>
        <button className={btn} disabled={cols <= 1} onClick={() => update({ ...grid, rows: grid.rows.map((r) => r.slice(0, -1)) })}>
          <Columns2 className="size-3.5" /> <Minus className="size-3" /> Column
        </button>
        <label className="ml-auto inline-flex items-center gap-1.5 text-xs text-slate-600">
          <input type="checkbox" checked={grid.head} onChange={(e) => update({ ...grid, head: e.target.checked })} className="rounded text-aqua-600" /> First row is header
        </label>
      </div>
      <div className="overflow-x-auto rounded-lg ring-1 ring-slate-200">
        <table className="w-full border-collapse text-sm">
          <tbody>
            {grid.rows.map((row, r) => (
              <tr key={r} className={grid.head && r === 0 ? "bg-slate-50 font-semibold" : ""}>
                {row.map((cell, c) => (
                  <td key={c} className="min-w-20 border border-slate-200 p-0">
                    <div
                      contentEditable
                      suppressContentEditableWarning
                      className="aq-editable min-h-8 px-2 py-1.5 outline-none focus:bg-aqua-50/50"
                      onBlur={(e) => {
                        const value = e.currentTarget.innerHTML;
                        if (value === cell) return;
                        update({ ...grid, rows: grid.rows.map((rr, ri) => (ri === r ? rr.map((cc, ci) => (ci === c ? value : cc)) : rr)) });
                      }}
                      dangerouslySetInnerHTML={{ __html: cell }}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
