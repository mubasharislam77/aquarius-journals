import "server-only";
import { escXml as esc } from "@/lib/export/shared";
import type { Readiness } from "@/lib/indexing/load";
import type { HjrsOutlook } from "@/lib/indexing/hjrs";
import type { JatsSample } from "@/lib/indexing/jats";
import type { Status } from "@/lib/indexing/types";

export const REPORT_CSP = "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'self'";

const LABEL: Record<Status, string> = { met: "Met", partly: "Partly", missing: "Missing", unknown: "Can’t assess" };
const tone = (s: number) => (s >= 80 ? "#059669" : s >= 60 ? "#0891b2" : s >= 35 ? "#d97706" : "#e11d48");
const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "—");

const CSS = `
*{box-sizing:border-box}body{margin:0;background:#eef2f7;color:#0f172a;font:13px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
.page{max-width:900px;margin:24px auto;background:#fff;padding:40px 44px;border-radius:16px;box-shadow:0 10px 30px -15px rgba(15,23,42,.3)}
.bar{display:flex;justify-content:flex-end;max-width:900px;margin:16px auto 0}.bar button{font:600 13px system-ui;padding:8px 14px;border-radius:10px;border:0;background:#0e7490;color:#fff;cursor:pointer}
header{position:relative;border-radius:14px;padding:28px;padding-right:150px;color:#fff;margin-bottom:24px}header .seal{position:absolute;right:24px;top:50%;transform:translateY(-50%);width:104px;height:auto}header small{letter-spacing:.18em;text-transform:uppercase;opacity:.75;font-weight:600;font-size:11px}
header h1{margin:6px 0 4px;font-size:26px;line-height:1.2}header p{margin:0;opacity:.85}
h2{font-size:16px;margin:28px 0 10px;padding-bottom:6px;border-bottom:2px solid #e2e8f0}
.scores{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.score{border:1px solid #e2e8f0;border-radius:12px;padding:14px;text-align:center}
.score b{display:block;font-size:28px}.score span{font-size:12px;color:#475569}
.cat{display:flex;gap:14px;align-items:center;border:1px solid #fcd34d;background:#fffbeb;border-radius:12px;padding:14px;margin-top:12px}
.cat i{font-style:normal;display:grid;place-items:center;width:44px;height:44px;border-radius:10px;background:#fbbf24;font-weight:800;font-size:20px;flex-shrink:0}
table{width:100%;border-collapse:collapse;margin-top:6px}th,td{text-align:left;vertical-align:top;padding:7px 8px;border-bottom:1px solid #e2e8f0}th{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#64748b}
td.s{white-space:nowrap;font-weight:600}.met{color:#047857}.partly{color:#b45309}.missing{color:#be123c}.unknown{color:#64748b}
.req{color:#64748b;font-size:12px}.gp{font-size:10px;color:#6d28d9;border:1px solid #ddd6fe;border-radius:99px;padding:0 6px;margin-left:4px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 24px}.grid div{display:flex;justify-content:space-between;border-bottom:1px dashed #e2e8f0;padding:4px 0}
ol li,ul li{margin:4px 0}.note{font-size:12px;color:#475569}.src a{color:#0e7490;word-break:break-all}
footer{margin-top:28px;font-size:11px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:10px}
@media (max-width:640px){.page{padding:20px;margin:0;border-radius:0}.scores{grid-template-columns:1fr 1fr}.grid{grid-template-columns:1fr}}
@media print{body{background:#fff}.page{margin:0;max-width:none;box-shadow:none;padding:0}.bar{display:none}section{break-inside:avoid-page}tr{break-inside:avoid}@page{size:A4;margin:16mm}}
`;

function evidenceRows(r: Readiness, jats: JatsSample) {
  const e = r.evidence;
  const n = e.scopeCount;
  const rows: [string, string][] = [
    ["Articles assessed", `${n} (${e.scope === "published" ? "published" : "in production"})`],
    ["Published issues", String(e.issues.published)],
    ["Valid ISSN", [e.issn.onlineValid && `e ${e.issn.online}`, e.issn.printValid && `p ${e.issn.print}`].filter(Boolean).join(", ") || "None"],
    ["Articles with DOI", pct(e.doi.withDoi, n)],
    ["English abstract", pct(e.content.englishAbstract, n)],
    ["Conflict & funding statements", pct(e.content.declarations, n)],
    ["CRediT for all authors", pct(e.content.credit, n)],
    ["Authors with ORCID", pct(e.authors.orcid, e.authors.total)],
    ["International authors", pct(e.authors.foreign, e.authors.known)],
    ["Papers with in-house author", pct(e.perIssue.inHouseArticles, n)],
    ["Board members (international)", `${e.board.total} (${pct(e.board.foreign, e.board.total)})`],
    ["References with DOI", pct(e.references.withDoi, e.references.total)],
    ["JATS 1.3 valid (sample)", jats.checked && jats.available ? `${jats.valid}/${jats.checked}` : "Not checked"],
  ];
  return rows.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("");
}

export function readinessReport(r: Readiness, outlook: HjrsOutlook, jats: JatsSample, generated: Date, seal: { uri: string; institution: { name: string } } | null = null) {
  const date = generated.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const sources = [...new Map(r.schemes.flatMap((s) => s.sources).map((s) => [s.url, s])).values()];
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(r.journal.name)} · Indexing readiness report</title><style>${CSS}</style></head><body>
<div class="bar"><button onclick="window.print()">Print or save as PDF</button></div>
<main class="page">
<header style="background:linear-gradient(130deg,${esc(r.journal.accent)},#0a1730 80%)">${seal ? `<img class="seal" src="${seal.uri}" alt="${esc(seal.institution.name)}">` : ""}<small>Indexing readiness report</small><h1>${esc(r.journal.name)}</h1><p>${esc([r.journal.publisher, r.journal.issnOnline && `eISSN ${r.journal.issnOnline}`, r.journal.issnPrint && `pISSN ${r.journal.issnPrint}`].filter(Boolean).join(" · "))}</p><p style="margin-top:8px">Prepared ${esc(date)}</p></header>
<section><h2>Summary</h2><div class="scores">${r.schemes.map((s) => `<div class="score"><b style="color:${tone(s.score)}">${s.score}%</b><span>${esc(s.name)}<br>${s.met} of ${s.total} criteria met</span></div>`).join("")}</div>
<div class="cat"><i>${esc(outlook.likely)}</i><div><b>${outlook.likely === "—" ? "Not yet ready for HJRS recognition" : `Likely HJRS category ${esc(outlook.likely)}`}</b><br><span class="note">${esc(outlook.basis)}</span></div></div>
${outlook.steps.length ? `<p class="note" style="margin-top:10px"><b>To reach ${esc(outlook.nextTarget)}:</b> ${outlook.steps.map((s) => `${s.done === true ? "✓" : s.done === "partly" ? "◐" : "○"} ${esc(s.label)}`).join(" · ")}</p>` : ""}</section>
<section><h2>Priority actions</h2>${r.fixes.length ? `<ol>${r.fixes.slice(0, 10).map((f) => `<li><b>${esc(f.title)}</b> <span class="note">(${esc(f.schemes.join(", "))})</span><br><span class="note">${esc(f.evidence)}</span></li>`).join("")}</ol>` : "<p>No open actions.</p>"}</section>
<section><h2>Evidence</h2><div class="grid">${evidenceRows(r, jats)}</div></section>
${r.schemes.map((s) => `<section><h2>${esc(s.name)} · ${s.score}%</h2><p class="note">${esc(s.summary)}</p><table><thead><tr><th>Criterion</th><th>Evidence</th><th>Status</th></tr></thead><tbody>${s.criteria.map((c) => `<tr><td><b>${esc(c.title)}</b>${c.official ? "" : '<span class="gp">good practice</span>'}<div class="req">${esc(c.requirement)}</div></td><td>${esc(c.evidence)}</td><td class="s ${c.status}">${LABEL[c.status]}</td></tr>`).join("")}</tbody></table>${s.notes.map((n) => `<p class="note">${esc(n)}</p>`).join("")}</section>`).join("\n")}
<section class="src"><h2>Sources</h2><ul>${sources.map((s) => `<li>${esc(s.label)}<br><a href="${esc(s.url)}">${esc(s.url)}</a></li>`).join("")}</ul><p class="note">Criteria last checked against these sources on ${esc(r.schemes[0]?.checkedOn ?? "")}. Scores are guidance computed by Aquarius from the journal profile and production data; citation metrics, committee judgements and the Cabells list cannot be assessed and are excluded from the scores.</p></section>
<footer>Generated by Aquarius on ${esc(date)}.</footer>
</main></body></html>`;
}
