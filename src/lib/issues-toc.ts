import { ARTICLE_TYPES, type ArticleType } from "@/lib/types";
import { escXml as esc } from "@/lib/export/shared";
import { dirFor } from "@/lib/rtl";

export type TocEntry = { folder: string; title: string; authors: string; pages: string; doi: string; articleType: ArticleType; lang: string };

export function issueTocHtml(o: { journalName: string; accent: string; label: string; title: string; published: string; entries: TocEntry[]; lang: string; fontFaces: string }) {
  const accent = /^#[0-9a-f]{3,8}$/i.test(o.accent) ? o.accent : "#0e7490";
  const rows = o.entries
    .map(
      (e, i) => `<li lang="${esc(e.lang)}" dir="${dirFor(e.lang)}"><span class="n">${i + 1}</span><div class="t"><small>${esc(ARTICLE_TYPES[e.articleType] ?? "")}</small><a href="${esc(e.folder)}/article.html">${esc(e.title)}</a><em>${esc(e.authors)}</em>${e.doi ? `<code>doi:${esc(e.doi)}</code>` : ""}<nav><a href="${esc(e.folder)}/article.html">HTML</a><a href="${esc(e.folder)}/article.xml">JATS XML</a></nav></div><span class="p" dir="ltr">${esc(e.pages)}</span></li>`,
    )
    .join("");
  return `<!DOCTYPE html><html lang="${esc(o.lang)}" dir="${dirFor(o.lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(o.journalName)} · ${esc(o.label)}</title><style>
body{margin:0;font:15px/1.55 Georgia,serif;color:#0f172a;background:#f8fafc}
header{background:linear-gradient(150deg,${accent},#0a1730 85%);color:#fff;padding:48px 24px}
header div,main{max-width:860px;margin:auto}
header small{font:600 11px system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;opacity:.75}
header h1{font:600 40px/1.1 system-ui,sans-serif;margin:12px 0 6px}
header p{font:15px system-ui,sans-serif;opacity:.85;margin:0}
main{padding:24px}
h2{font:600 18px system-ui,sans-serif}
ol{list-style:none;padding:0;margin:0}
li{display:flex;gap:16px;align-items:flex-start;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:16px;margin-bottom:10px}
.n{font:600 13px system-ui,sans-serif;color:#94a3b8;min-width:20px}
.t{flex:1;min-width:0}
.t small{display:block;font:600 11px system-ui,sans-serif;color:${accent};text-transform:uppercase;letter-spacing:.08em}
.t>a{font-size:17px;color:inherit;text-decoration:none;font-weight:600}
.t em{display:block;font:13px system-ui,sans-serif;color:#64748b;font-style:normal;margin-top:2px}
code{font-size:12px;color:#475569}
nav{margin-top:6px;font:12px system-ui,sans-serif}
nav a{color:${accent};margin-right:12px}
.p{font:600 13px system-ui,sans-serif;color:${accent};white-space:nowrap}
li[dir=rtl] .t,li[dir=rtl] .t em{font-family:"Noto Nastaliq Urdu","Noto Naskh Arabic",system-ui,serif;line-height:2.1}
li[dir=rtl] nav a{margin:0 0 0 12px}
[dir=rtl] .n{text-align:left}
${o.fontFaces}
</style></head><body>
<header><div><small>${esc(o.journalName)}</small><h1>${esc(o.label)}</h1><p>${esc([o.title, o.published].filter(Boolean).join(" · "))}</p></div></header>
<main><h2>Contents · ${o.entries.length} articles</h2><ol>${rows}</ol></main>
</body></html>`;
}
