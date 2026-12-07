import type { NextRequest } from "next/server";
import { Asset } from "@/lib/models";
import { detectRoles } from "@/lib/import/detect";
import { looksLikeMarkdown, readDocx, readMarkdown, readPlainText, type ReadResult } from "@/lib/import/readers";
import { readPdf } from "@/lib/import/pdf";
import { ImportError, looksLikeJats, readJats, type JatsResult } from "@/lib/import/jats";
import { jatsUpdates } from "@/lib/import/jats-apply";
import { TOKEN_RE } from "@/lib/tokens";
import type { Equation, Footnote } from "@/lib/types";
import { AccessError, requireArticle } from "@/app/actions/access";
import { recordActivity } from "@/lib/models/activity";

const MAX_BYTES = 25 * 1024 * 1024;
const IMAGE_TYPES = /^image\/(png|jpe?g|gif|webp|svg\+xml|bmp|tiff)$/;

function jats(source: string) {
  try {
    return readJats(source);
  } catch (error) {
    if (error instanceof ImportError) throw new AccessError(error.message);
    throw error;
  }
}

async function read(form: FormData): Promise<{ result: ReadResult | JatsResult; name: string }> {
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_BYTES) throw new AccessError("Files must be 25 MB or smaller.");
    const name = file.name;
    const ext = name.toLowerCase().split(".").pop() ?? "";
    if (ext === "docx") return { result: await readDocx(Buffer.from(await file.arrayBuffer())), name };
    if (ext === "md" || ext === "markdown") return { result: readMarkdown(await file.text()), name };
    if (ext === "txt") return { result: readPlainText(await file.text()), name };
    if (ext === "doc") throw new AccessError("Old .doc files aren’t supported. Open the file in Word and save it as .docx.");
    if (ext === "pdf") return { result: await readPdf(Buffer.from(await file.arrayBuffer())), name };
    if (ext === "xml") return { result: jats(await file.text()), name };
    throw new AccessError("Upload a .docx, .pdf, .xml, .md or .txt file.");
  }
  const text = String(form.get("text") ?? "").trim();
  if (!text) throw new AccessError("Choose a file or paste the manuscript text.");
  if (text.length > 2_000_000) throw new AccessError("Pasted text is too long.");
  if (/^\s*(<\?xml[^>]*>\s*)?(<!DOCTYPE[^>]*>\s*)?<article[\s>]/.test(text) && looksLikeJats(text)) return { result: jats(text), name: "Pasted JATS XML" };
  return { result: looksLikeMarkdown(text) ? readMarkdown(text) : readPlainText(text), name: "Pasted text" };
}

export async function POST(request: NextRequest, ctx: RouteContext<"/api/articles/[id]/import">) {
  const { id } = await ctx.params;
  try {
    const { userId, article } = await requireArticle(id, "article.import");
    const { result, name } = await read(await request.formData());
    if (!result.blocks.length && !("front" in result)) throw new AccessError("No text was found in that file.");

    const keep = new Set(article.body.map((b) => b.assetId).filter(Boolean));
    await Asset.deleteMany({ articleId: article._id, _id: { $nin: [...keep] } });

    const saved = new Map<string, string>();
    for (const image of result.images) {
      if (!IMAGE_TYPES.test(image.contentType) || image.data.length > 12 * 1024 * 1024) continue;
      const asset = await Asset.create({ articleId: article._id, contentType: image.contentType, data: image.data });
      saved.set(`pending:${image.index}`, asset._id.toString());
    }
    const isJats = "front" in result;
    const kept = result.blocks.map((b) => (b.assetId ? { ...b, assetId: saved.get(b.assetId) } : b)).filter((b) => b.role !== "image" || b.assetId);
    const blocks = isJats ? kept : detectRoles(kept);
    const front = isJats ? jatsUpdates(result, article.toObject().declarations ?? {}) : { set: {}, filled: [] as string[] };
    const used = new Set<string>();
    for (const b of article.body) for (const m of b.html.matchAll(TOKEN_RE)) used.add(m[2]);
    const keepEquations = (article.toObject().equations as Equation[]).filter((e) => used.has(e.id));
    const keepFootnotes = (article.toObject().footnotes as Footnote[]).filter((f) => used.has(f.id));
    article.set({
      ...front.set,
      blocks,
      sourceName: name,
      importedAt: new Date(),
      importWarnings: result.warnings.slice(0, 30),
      equations: [...keepEquations, ...result.equations],
      footnotes: [...keepFootnotes, ...result.footnotes],
    });
    await article.save();
    await recordActivity({ journalId: article.journalId, articleId: article._id, actorId: userId, kind: "import", data: { source: name } });
    return Response.json({ ok: true, blocks: blocks.length, images: saved.size, equations: result.equations.length, footnotes: result.footnotes.length, filled: front.filled, warnings: result.warnings });
  } catch (error) {
    if (error instanceof AccessError) return Response.json({ ok: false, error: error.message }, { status: 400 });
    console.error(error);
    return Response.json({ ok: false, error: "We couldn’t read that file. Check it opens in Word and try again." }, { status: 500 });
  }
}
