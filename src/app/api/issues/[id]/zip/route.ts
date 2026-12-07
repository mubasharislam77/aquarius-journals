import type { NextRequest } from "next/server";
import JSZip from "jszip";
import { isObjectId } from "@/lib/db";
import { Article, Issue } from "@/lib/models";
import { toIssueDTO } from "@/lib/dto";
import { loadExport } from "@/lib/export/load";
import { slugify } from "@/lib/export/build";
import { articleZip } from "@/lib/export/zip";
import { authorName } from "@/lib/export/shared";
import { issueLabel, placements } from "@/lib/issues";
import { issueTocHtml, type TocEntry } from "@/lib/issues-toc";
import { issueFontFaces } from "@/lib/issue-print";
import { AccessError, requireJournalMember } from "@/app/actions/access";

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/issues/[id]/zip">) {
  const { id } = await ctx.params;
  try {
    if (!isObjectId(id)) throw new AccessError("Not found");
    const doc = await Issue.findById(id).lean();
    if (!doc) throw new AccessError("Not found");
    const { userId, journal } = await requireJournalMember(doc.journalId.toString(), "article.export");
    const issue = toIssueDTO(doc as never);
    const top = slugify(`${journal.abbreviation || journal.name} vol ${issue.volume} no ${issue.issue}`);
    const zip = new JSZip();
    const entries: TocEntry[] = [];
    for (const p of placements(issue)) {
      const article = await Article.findOne({ _id: p.articleId, journalId: doc.journalId });
      if (!article) continue;
      const bundle = await loadExport(article, userId, true);
      bundle.article = { ...bundle.article, volume: issue.volume, issue: issue.issue, fpage: p.fpage, lpage: p.lpage, elocationId: p.elocationId, published: issue.published || bundle.article.published };
      const folder = `${String(entries.length + 1).padStart(2, "0")}-${slugify(bundle.article.title)}`;
      const part = await articleZip(bundle, `${top}/${folder}`);
      part.forEach((path, file) => {
        if (!file.dir) zip.file(path, file.async("uint8array"));
      });
      entries.push({
        folder,
        title: bundle.article.title || "Untitled article",
        authors: bundle.article.authors.map(authorName).join(", "),
        pages: p.fpage ? `${p.fpage}–${p.lpage}` : p.elocationId,
        doi: bundle.article.doi,
        articleType: bundle.article.articleType,
        lang: bundle.article.language || "en",
      });
    }
    const label = issueLabel(issue);
    zip.file(`${top}/index.html`, issueTocHtml({ journalName: journal.name, accent: journal.accent || "#0e7490", label, title: issue.title, published: issue.published, entries, lang: journal.language || "en", fontFaces: issueFontFaces(entries.map((e) => e.lang)) }));
    zip.file(
      `${top}/manifest.json`,
      JSON.stringify(
        {
          generator: "Aquarius",
          generatedAt: new Date().toISOString(),
          journal: { name: journal.name, abbreviation: journal.abbreviation, issnOnline: journal.issnOnline, issnPrint: journal.issnPrint, publisher: journal.publisher },
          issue: { label, volume: issue.volume, issue: issue.issue, year: issue.year, title: issue.title, published: issue.published, status: issue.status, numbering: issue.numbering },
          toc: "index.html",
          articles: entries.map((e, i) => ({ order: i + 1, folder: e.folder, title: e.title, authors: e.authors, pages: e.pages, doi: e.doi, language: e.lang, files: { xml: `${e.folder}/article.xml`, html: `${e.folder}/article.html`, manifest: `${e.folder}/manifest.json` } })),
        },
        null,
        2,
      ),
    );
    const data = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
    return new Response(new Blob([data as BlobPart]), { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${top}.zip"`, "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AccessError) return new Response("Not found", { status: 404 });
    throw error;
  }
}
