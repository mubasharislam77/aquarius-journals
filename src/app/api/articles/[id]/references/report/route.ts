import type { NextRequest } from "next/server";
import { Journal } from "@/lib/models";
import { toArticleDTO } from "@/lib/dto";
import { CITATION_STYLES, type CitationStyle } from "@/lib/types";
import { citedReferenceIndexes } from "@/lib/export/shared";
import { slugify } from "@/lib/export/build";
import { checkReferences } from "@/lib/references/check";
import { referenceReportCsv, referenceReportHtml } from "@/lib/references/report";
import { AccessError, requireArticle } from "@/app/actions/access";

const REPORT_CSP = "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'self'";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/articles/[id]/references/report">) {
  const { id } = await ctx.params;
  try {
    const { article: doc } = await requireArticle(id, "article.view");
    const article = toArticleDTO(doc.toObject() as never);
    const hasBody = article.body.some((b) => b.text?.trim() || b.html?.trim());
    const cited = hasBody ? new Set([...citedReferenceIndexes(article)].map((i) => article.references[i]?.id).filter(Boolean)) : undefined;
    const format = request.nextUrl.searchParams.get("format") ?? "json";
    if (format === "json") return Response.json({ ok: true, checked: hasBody, cited: cited ? [...cited] : [] }, { headers: { "Cache-Control": "no-store" } });
    const rows = checkReferences(article.references, cited);
    const name = `${slugify(article.title)}-reference-check`;
    if (format === "csv") {
      return new Response(referenceReportCsv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}.csv"`, "Cache-Control": "no-store" } });
    }
    if (format === "html") {
      const journal = await Journal.findById(doc.journalId).select("name citationStyle").lean();
      const asked = request.nextUrl.searchParams.get("style") ?? "";
      const style = (asked in CITATION_STYLES ? asked : journal?.citationStyle || "apa") as CitationStyle;
      const html = referenceReportHtml(rows, { articleTitle: article.title, journalName: journal?.name ?? "", style, citedChecked: hasBody });
      return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": REPORT_CSP, "Cache-Control": "no-store" } });
    }
    return new Response("Unknown format", { status: 404 });
  } catch (error) {
    if (error instanceof AccessError) return new Response("Not found", { status: 404 });
    throw error;
  }
}
