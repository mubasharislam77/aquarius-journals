import type { NextRequest } from "next/server";
import { isObjectId } from "@/lib/db";
import { Supplement } from "@/lib/models";
import { fileStream } from "@/lib/files";
import { AccessError, requireArticle, requireUserId } from "@/app/actions/access";

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/supplements/[id]">) {
  const { id } = await ctx.params;
  try {
    await requireUserId();
    if (!isObjectId(id)) return new Response("Not found", { status: 404 });
    const sup = await Supplement.findById(id).lean();
    if (!sup) return new Response("Not found", { status: 404 });
    await requireArticle(sup.articleId.toString(), "article.view");
    return new Response(await fileStream(sup.fileId), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Length": String(sup.size),
        "Content-Disposition": `attachment; filename="${sup.name.replace(/[^\w.\- ]+/g, "_")}"; filename*=UTF-8''${encodeURIComponent(sup.name)}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof AccessError) return new Response("Not found", { status: 404 });
    throw error;
  }
}
