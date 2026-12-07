import type { CitationStyle } from "@/lib/types";
import { escapeHtml as e } from "@/lib/import/html";
import { formatReference } from "@/lib/references/format";
import { issueCounts, needsAttention, REF_ISSUES, type RefCheck, type RefIssue } from "@/lib/references/check";

const TEXT_FIELDS = ["year", "title", "source", "volume", "issue", "pages", "doi", "url", "raw"] as const;
const FIELDS = ["authors", ...TEXT_FIELDS] as const;

function csvCell(value: string | number) {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function referenceReportCsv(rows: RefCheck[]) {
  const header = ["number", "status", "issues", ...FIELDS];
  const lines = rows.map(({ ref, index, issues }) =>
    [index + 1, needsAttention({ ref, index, issues }) ? "needs attention" : issues.length ? "check" : "ok", issues.map((i) => REF_ISSUES[i]).join("; "), ref.authors.join("; "), ...TEXT_FIELDS.map((f) => ref[f])].map(csvCell).join(","),
  );
  return `﻿${[header.join(","), ...lines].join("\r\n")}\r\n`;
}

const TONE: Partial<Record<RefIssue, string>> = { "missing-doi": "soft", "not-cited": "info" };

export function referenceReportHtml(rows: RefCheck[], meta: { articleTitle: string; journalName: string; style: CitationStyle; citedChecked: boolean }) {
  const counts = issueCounts(rows);
  const attention = rows.filter(needsAttention).length;
  const stats = [
    ["References", rows.length],
    ["Need attention", attention],
    ...Object.entries(REF_ISSUES)
      .filter(([k]) => meta.citedChecked || k !== "not-cited")
      .map(([k, label]) => [label, counts[k as RefIssue]]),
  ];
  const body = rows
    .map(({ ref, index, issues }) => {
      const tags = issues.map((i) => `<span class="tag ${TONE[i] ?? "warn"}">${e(REF_ISSUES[i])}</span>`).join("") || `<span class="tag ok">No issues</span>`;
      const fields = FIELDS.filter((f) => f !== "raw")
        .map((f) => [f, f === "authors" ? ref.authors.join("; ") : ref[f]] as const)
        .filter(([, v]) => v)
        .map(([k, v]) => `<dt>${e(k)}</dt><dd>${e(v)}</dd>`)
        .join("");
      return `<tr><td class="n">${index + 1}</td><td><div class="ref">${formatReference(ref, meta.style)}</div><div class="tags">${tags}</div>${fields ? `<dl>${fields}</dl>` : ""}</td></tr>`;
    })
    .join("");
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Reference check · ${e(meta.articleTitle || "Untitled article")}</title><style>
body{font:14px/1.5 system-ui,sans-serif;color:#0f172a;margin:0;padding:32px;max-width:1000px;margin:auto}
header{border-bottom:2px solid #0e7490;padding-bottom:16px;margin-bottom:20px}
header small{letter-spacing:.14em;text-transform:uppercase;color:#64748b;font-size:11px}
h1{font-size:22px;margin:4px 0}
.stats{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 20px}
.stat{border:1px solid #e2e8f0;border-radius:10px;padding:8px 12px;min-width:90px}
.stat b{display:block;font-size:20px}
.stat span{font-size:11px;color:#64748b}
table{width:100%;border-collapse:collapse}
td{border-top:1px solid #e2e8f0;padding:10px 6px;vertical-align:top}
td.n{width:32px;color:#94a3b8;font-weight:600;text-align:right}
.ref{font-family:Georgia,serif;overflow-wrap:anywhere}
.ref a{color:#0e7490}
.tags{margin:6px 0}
.tag{display:inline-block;font-size:11px;font-weight:600;border-radius:6px;padding:1px 6px;margin:0 4px 4px 0}
.warn{background:#fef3c7;color:#92400e}.soft{background:#f1f5f9;color:#475569}.info{background:#e0f2fe;color:#075985}.ok{background:#dcfce7;color:#166534}
dl{display:grid;grid-template-columns:max-content 1fr;gap:2px 12px;margin:0;font-size:12px;color:#475569}
dt{font-weight:600;text-transform:capitalize}dd{margin:0;overflow-wrap:anywhere}
@media print{body{padding:0}tr{break-inside:avoid}}
</style></head><body>
<header><small>${e(meta.journalName)} · Reference check report</small><h1>${e(meta.articleTitle || "Untitled article")}</h1><div style="color:#64748b;font-size:12px">Generated ${e(new Date().toISOString().slice(0, 10))}${meta.citedChecked ? "" : " · citation check skipped (no body text)"}</div></header>
<div class="stats">${stats.map(([label, n]) => `<div class="stat"><b>${n}</b><span>${e(String(label))}</span></div>`).join("")}</div>
<table><tbody>${body}</tbody></table>
<script>window.addEventListener('load',()=>{if(location.hash==='#print')setTimeout(()=>window.print(),300)})</script>
</body></html>`;
}
