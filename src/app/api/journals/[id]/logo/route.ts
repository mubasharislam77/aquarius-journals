import type { NextRequest } from "next/server";
import { isObjectId } from "@/lib/db";
import { Journal } from "@/lib/models";
import { AccessError, requireJournalMember, requireUserId } from "@/app/actions/access";

const MAX = 1024 * 1024;

function sniff(b: Uint8Array) {
  if (b[0] === 0x89 && b[1] === 0x50) return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  return "";
}

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/journals/[id]/logo">) {
  const { id } = await ctx.params;
  try {
    const userId = await requireUserId();
    if (!isObjectId(id)) return new Response("Not found", { status: 404 });
    const journal = await Journal.findOne({ _id: id, "members.userId": userId }).select("logo").lean();
    const logo = journal?.logo as { contentType?: string; data?: { buffer: ArrayBufferLike; byteOffset?: number; byteLength?: number } } | undefined;
    if (!logo?.data || !logo.contentType) return new Response("Not found", { status: 404 });
    const bytes = Uint8Array.from(new Uint8Array(logo.data.buffer, logo.data.byteOffset ?? 0, logo.data.byteLength));
    return new Response(bytes, { headers: { "Content-Type": logo.contentType, "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff" } });
  } catch (error) {
    if (error instanceof AccessError) return new Response("Not found", { status: 404 });
    throw error;
  }
}

export async function POST(request: NextRequest, ctx: RouteContext<"/api/journals/[id]/logo">) {
  const { id } = await ctx.params;
  try {
    const { journal } = await requireJournalMember(id, "journal.settings");
    const file = (await request.formData()).get("file");
    if (!(file instanceof File) || !file.size) throw new AccessError("Choose an image.");
    if (file.size > MAX) throw new AccessError("The logo must be 1 MB or smaller.");
    const data = Buffer.from(await file.arrayBuffer());
    const contentType = sniff(data);
    if (!contentType) throw new AccessError("Use a PNG, JPEG or WebP image.");
    journal.set({ logo: { contentType, data, updatedAt: new Date() } });
    await journal.save();
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof AccessError) return Response.json({ ok: false, error: error.message }, { status: 400 });
    throw error;
  }
}

export async function DELETE(_request: NextRequest, ctx: RouteContext<"/api/journals/[id]/logo">) {
  const { id } = await ctx.params;
  try {
    const { journal } = await requireJournalMember(id, "journal.settings");
    journal.set("logo.contentType", "");
    journal.set("logo.data", undefined);
    journal.set("logo.updatedAt", new Date());
    await journal.save();
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof AccessError) return Response.json({ ok: false, error: error.message }, { status: 400 });
    throw error;
  }
}
