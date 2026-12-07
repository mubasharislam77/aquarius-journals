import type { NextRequest } from "next/server";
import { isObjectId } from "@/lib/db";
import { Article, Issue } from "@/lib/models";
import { toIssueDTO } from "@/lib/dto";
import { loadExport } from "@/lib/export/load";
import { galleyHtml, GALLEY_CSP } from "@/lib/export/build";
import { institutionSealDataUri } from "@/lib/institution-assets";
import { escXml as esc, authorName } from "@/lib/export/shared";
import { issueLabel, placements } from "@/lib/issues";
import { AccessError, requireJournalMember } from "@/app/actions/access";
import { articleStyle, issueCss } from "@/lib/issue-print";
import { dirFor } from "@/lib/rtl";

const EXTRA = `
.cover{min-height:92vh;display:flex;flex-direction:column;justify-content:space-between;padding:64px;color:#fff;border-radius:0;page-break-after:always}
.cover-top{display:flex;justify-content:space-between;align-items:flex-start;gap:24px}.cover .seal{width:120px;height:auto}.cover small{letter-spacing:.2em;text-transform:uppercase;opacity:.75;font:600 12px system-ui,sans-serif}
.cover h1{font:600 56px/1.05 system-ui,sans-serif;margin:0}
.cover p{font:18px system-ui,sans-serif;opacity:.85}
.toc{page-break-after:always}
.toc h2{margin-top:0}
.toc ol{list-style:none;padding:0}
.toc li{display:flex;gap:16px;align-items:baseline;padding:10px 0;border-bottom:1px solid #e2e8f0}
.toc li a{color:inherit;text-decoration:none;flex:1}
.toc li em{display:block;font:13px system-ui,sans-serif;color:#64748b;font-style:normal}
.toc li span{font:600 13px system-ui,sans-serif;color:#0e7490;white-space:nowrap}
.issue-article{page-break-before:always}
@media screen{.issue-article,.toc{margin-top:32px}}
`;

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/issues/[id]/print">) {
  const { id } = await ctx.params;
  try {
    if (!isObjectId(id)) throw new AccessError("Not found");
    const doc = await Issue.findById(id).lean();
    if (!doc) throw new AccessError("Not found");
    const { userId, journal } = await requireJournalMember(doc.journalId.toString(), "article.view");
    const lang = journal.language || "en";
    const issue = toIssueDTO(doc as never);
    const placed = placements(issue);
    const parts: { title: string; authors: string; pages: string; html: string; style: ReturnType<typeof articleStyle> }[] = [];
    let journalName = "";
    const seal = await institutionSealDataUri();
    let accent = "#0e7490";
    for (const p of placed) {
      const article = await Article.findOne({ _id: p.articleId, journalId: doc.journalId });
      if (!article) continue;
      const bundle = await loadExport(article, userId);
      bundle.article = { ...bundle.article, volume: issue.volume, issue: issue.issue, fpage: p.fpage, lpage: p.lpage, elocationId: p.elocationId, published: issue.published || bundle.article.published };
      journalName = bundle.journal.name;
      accent = bundle.journal.accent;
      const html = galleyHtml(bundle, "online");
      const body = html.match(/<article class="page">([\s\S]*?)<\/article>/)?.[1] ?? "";
      parts.push({ title: bundle.article.title || "Untitled", authors: bundle.article.authors.map(authorName).join(", "), pages: p.fpage ? `${p.fpage}–${p.lpage}` : p.elocationId, html: body, style: articleStyle(bundle, html, `a${parts.length + 1}`) });
    }
    const page = `<!DOCTYPE html><html lang="${esc(lang)}" dir="${dirFor(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(journalName)} · ${esc(issueLabel(issue))}</title><style>${issueCss(parts.map((p) => p.style))}${EXTRA}</style></head><body>
<section class="cover" style="background:linear-gradient(150deg,${esc(accent)},#0a1730 85%)"><div class="cover-top"><small>${esc(journalName)}</small>${seal ? `<img class="seal" src="${seal.uri}" alt="${esc(seal.institution.name)}">` : ""}</div><div><h1>Volume ${esc(issue.volume)}<br>Issue ${esc(issue.issue)}</h1><p>${esc([issue.title, issue.year].filter(Boolean).join(" · "))}</p></div><p>${parts.length} articles</p></section>
<article class="page toc"><h2>Contents</h2><ol>${parts.map((p, i) => `<li lang="${esc(p.style.lang)}" dir="${p.style.dir}"><a href="#a${i + 1}">${esc(p.title)}<em>${esc(p.authors)}</em></a><span dir="ltr">${esc(p.pages)}</span></li>`).join("")}</ol></article>
${parts.map((p, i) => `<article class="page issue-article" id="a${i + 1}" lang="${esc(p.style.lang)}" dir="${p.style.dir}">${p.html}</article>`).join("\n")}
</body></html>`;
    return new Response(page, { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": GALLEY_CSP } });
  } catch (error) {
    if (error instanceof AccessError) return new Response("Not found", { status: 404 });
    throw error;
  }
}
