import type { NextRequest } from "next/server";
import { isObjectId } from "@/lib/db";
import { Asset } from "@/lib/models";
import { AccessError, requireArticle, requireUserId } from "@/app/actions/access";

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/assets/[id]">) {
  const { id } = await ctx.params;
  try {
    await requireUserId();
    if (!isObjectId(id)) return new Response("Not found", { status: 404 });
    const asset = await Asset.findById(id).lean();
    if (!asset) return new Response("Not found", { status: 404 });
    await requireArticle(asset.articleId.toString(), "article.view");
    const type = asset.contentType === "image/svg+xml" ? "application/octet-stream" : asset.contentType;
    const raw = asset.data as unknown as { buffer: ArrayBufferLike; byteOffset?: number; byteLength?: number };
    return new Response(Uint8Array.from(new Uint8Array(raw.buffer, raw.byteOffset ?? 0, raw.byteLength)), {
      headers: {
        "Content-Type": type,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof AccessError) return new Response("Not found", { status: 404 });
    throw error;
  }
}
