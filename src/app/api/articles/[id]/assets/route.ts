import type { NextRequest } from "next/server";
import { Asset } from "@/lib/models";
import { AccessError, requireArticle } from "@/app/actions/access";

const TYPES = /^image\/(png|jpe?g|gif|webp)$/;
const MAX = 12 * 1024 * 1024;

function sniff(bytes: Uint8Array) {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return "image/gif";
  if (bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return "image/webp";
  return "";
}

export async function POST(request: NextRequest, ctx: RouteContext<"/api/articles/[id]/assets">) {
  const { id } = await ctx.params;
  try {
    const { article } = await requireArticle(id, "article.edit");
    const file = (await request.formData()).get("file");
    if (!(file instanceof File) || !file.size) throw new AccessError("Choose an image.");
    if (file.size > MAX) throw new AccessError("Images must be 12 MB or smaller.");
    const data = Buffer.from(await file.arrayBuffer());
    const contentType = sniff(data);
    if (!TYPES.test(contentType)) throw new AccessError("Use a PNG, JPEG, GIF or WebP image.");
    const asset = await Asset.create({ articleId: article._id, contentType, data });
    return Response.json({ ok: true, id: asset._id.toString() });
  } catch (error) {
    if (error instanceof AccessError) return Response.json({ ok: false, error: error.message }, { status: 400 });
    console.error(error);
    return Response.json({ ok: false, error: "Upload failed." }, { status: 500 });
  }
}
