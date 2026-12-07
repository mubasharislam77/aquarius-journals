import type { NextRequest } from "next/server";
import { Supplement } from "@/lib/models";
import { putFile } from "@/lib/files";
import { toSupplementDTO } from "@/lib/dto";
import { AccessError, requireArticle } from "@/app/actions/access";

const MAX = 25 * 1024 * 1024;
const BLOCKED = /\.(exe|bat|cmd|com|msi|scr|js|vbs|ps1|sh|jar|app|dll)$/i;

export async function POST(request: NextRequest, ctx: RouteContext<"/api/articles/[id]/supplements">) {
  const { id } = await ctx.params;
  try {
    const { article } = await requireArticle(id, "article.edit");
    const files = (await request.formData()).getAll("file").filter((f): f is File => f instanceof File && f.size > 0);
    if (!files.length) throw new AccessError("Choose a file.");
    const count = await Supplement.countDocuments({ articleId: article._id });
    if (count + files.length > 50) throw new AccessError("An article can have up to 50 supplementary files.");
    const created = [];
    for (const [i, file] of files.entries()) {
      if (file.size > MAX) throw new AccessError(`${file.name} is larger than 25 MB.`);
      if (BLOCKED.test(file.name)) throw new AccessError(`${file.name}: executable files can’t be attached.`);
      const name = file.name.replace(/[\\/\u0000-\u001f]/g, "_").slice(-150);
      const contentType = /^[\w.+-]+\/[\w.+-]+$/.test(file.type) ? file.type : "application/octet-stream";
      const fileId = await putFile(name, contentType, Buffer.from(await file.arrayBuffer()));
      const doc = await Supplement.create({ articleId: article._id, fileId, name, contentType, size: file.size, order: count + i, label: `Supplementary file ${count + i + 1}` });
      created.push(toSupplementDTO(doc.toObject() as never));
    }
    return Response.json({ ok: true, supplements: created });
  } catch (error) {
    if (error instanceof AccessError) return Response.json({ ok: false, error: error.message }, { status: 400 });
    console.error(error);
    return Response.json({ ok: false, error: "Upload failed." }, { status: 500 });
  }
}
