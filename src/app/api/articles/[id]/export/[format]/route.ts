import type { NextRequest } from "next/server";
import { loadExport } from "@/lib/export/load";
import { articleXml, galleyHtml, GALLEY_CSP, slugify } from "@/lib/export/build";
import { toDocx } from "@/lib/export/docx";
import { articleZip } from "@/lib/export/zip";
import { AccessError, requireArticle } from "@/app/actions/access";
import { recordActivity } from "@/lib/models/activity";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/articles/[id]/export/[format]">) {
  const { id, format } = await ctx.params;
  const download = request.nextUrl.searchParams.get("download") === "1" || format === "zip" || format === "docx";
  try {
    const { userId, article: doc } = await requireArticle(id, download ? "article.export" : "article.view");
    const bundle = await loadExport(doc, userId, download);
    if (download) await recordActivity({ journalId: doc.journalId, articleId: doc._id, actorId: userId, kind: "export", data: { format } });
    const name = slugify(bundle.article.title);

    if (format === "jats") {
      return new Response(articleXml(bundle), {
        headers: {
          "Content-Type": "application/xml; charset=utf-8",
          ...(download ? { "Content-Disposition": `attachment; filename="${name}.xml"` } : {}),
        },
      });
    }

    if (format === "html" || format === "print") {
      let html = galleyHtml(bundle, download ? "standalone" : "online");
      if (format === "print") html = html.replace("</body>", "<script>window.addEventListener('load',()=>setTimeout(()=>window.print(),300))</script></body>");
      return new Response(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Security-Policy": GALLEY_CSP,
          ...(download ? { "Content-Disposition": `attachment; filename="${name}.html"` } : {}),
        },
      });
    }
    if (format === "zip") {
      const zip = await articleZip(bundle, name);
      const data = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
      return new Response(new Blob([data as BlobPart]), { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${name}.zip"` } });
    }
    if (format === "docx") {
      const data = await toDocx(bundle);
      return new Response(new Uint8Array(data), {
        headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "Content-Disposition": `attachment; filename="${name}.docx"` },
      });
    }
    return new Response("Unknown format", { status: 404 });
  } catch (error) {
    if (error instanceof AccessError) return new Response("Not found", { status: 404 });
    throw error;
  }
}
