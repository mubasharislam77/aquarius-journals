import type { NextRequest } from "next/server";
import * as z from "zod";
import { Article, Asset, Supplement } from "@/lib/models";
import { putFile, readFileBuffer } from "@/lib/files";
import { AuthorsSchema, BlocksSchema, BodySchema, DeclarationsSchema, DetailsSchema, FootnotesSchema, TranslationSchema, ReferencesSchema } from "@/lib/schemas";
import { latexToMathml } from "@/lib/math";
import { AccessError, requireJournalMember } from "@/app/actions/access";

const FORMAT = "aquarius-backup";
const MAX_UPLOAD = 200 * 1024 * 1024;

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/journals/[id]/backup">) {
  const { id } = await ctx.params;
  try {
    const { journal } = await requireJournalMember(id, "journal.backup");
    const articles = await Article.find({ journalId: journal._id }).lean();
    const ids = articles.map((a) => a._id);
    const assets = await Asset.find({ articleId: { $in: ids } }).lean();
    const sups = await Supplement.find({ articleId: { $in: ids } }).sort({ order: 1 }).lean();
    const supplements = [];
    for (const s of sups) supplements.push({ articleId: s.articleId.toString(), name: s.name, label: s.label, caption: s.caption, contentType: s.contentType, data: (await readFileBuffer(s.fileId)).toString("base64") });
    const j = journal.toObject();
    const backup = {
      format: FORMAT,
      version: 1,
      createdAt: new Date().toISOString(),
      journal: { name: j.name, abbreviation: j.abbreviation, publisher: j.publisher, issnPrint: j.issnPrint, issnOnline: j.issnOnline, doiPrefix: j.doiPrefix, citationStyle: j.citationStyle, license: j.license, language: j.language, accent: j.accent },
      articles: articles.map((a) => {
        const { _id, journalId, createdBy, __v, createdAt, updatedAt, ...rest } = a as Record<string, unknown>;
        void journalId;
        void createdBy;
        void __v;
        void createdAt;
        void updatedAt;
        return { id: String(_id), ...rest };
      }),
      assets: assets.map((a) => ({ id: a._id.toString(), articleId: a.articleId.toString(), contentType: a.contentType, data: Buffer.from(a.data.buffer, a.data.byteOffset, a.data.byteLength).toString("base64") })),
      supplements,
    };
    const name = (j.abbreviation || j.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40) || "journal";
    return new Response(JSON.stringify(backup), {
      headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="${name}-backup-${new Date().toISOString().slice(0, 10)}.aquarius.json"` },
    });
  } catch (error) {
    if (error instanceof AccessError) return new Response("Not found", { status: 404 });
    throw error;
  }
}

const Backup = z.object({
  format: z.literal(FORMAT),
  version: z.literal(1),
  articles: z.array(z.record(z.string(), z.unknown())).max(2000),
  assets: z.array(z.object({ id: z.string(), articleId: z.string(), contentType: z.string().regex(/^image\/(png|jpe?g|gif|webp|bmp|tiff|svg\+xml)$/), data: z.string() })).max(20000).default([]),
  supplements: z.array(z.object({ articleId: z.string(), name: z.string().max(200), label: z.string().max(200).default(""), caption: z.string().max(2000).default(""), contentType: z.string().max(120), data: z.string() })).max(5000).default([]),
});

export async function POST(request: NextRequest, ctx: RouteContext<"/api/journals/[id]/backup">) {
  const { id } = await ctx.params;
  try {
    const { userId, journal } = await requireJournalMember(id, "journal.restore");
    const file = (await request.formData()).get("file");
    if (!(file instanceof File) || !file.size) throw new AccessError("Choose a backup file.");
    if (file.size > MAX_UPLOAD) throw new AccessError("Backups larger than 200 MB can’t be restored here.");
    let parsed: z.infer<typeof Backup>;
    try {
      parsed = Backup.parse(JSON.parse(await file.text()));
    } catch {
      throw new AccessError("This isn’t an Aquarius backup file, or it is damaged.");
    }
    let restored = 0;
    for (const raw of parsed.articles) {
      const a = raw as Record<string, unknown>;
      const oldId = String(a.id ?? "");
      const details = DetailsSchema.safeParse({ ...a, articleType: a.articleType ?? "research-article", status: a.status ?? "draft", language: a.language ?? "en" });
      if (!details.success) continue;
      const article = new Article({ journalId: journal._id, createdBy: userId, ...details.data });
      const assetMap = new Map<string, string>();
      for (const asset of parsed.assets.filter((x) => x.articleId === oldId)) {
        const created = await Asset.create({ articleId: article._id, contentType: asset.contentType, data: Buffer.from(asset.data, "base64") });
        assetMap.set(asset.id, created._id.toString());
      }
      const remap = (list: unknown) => (Array.isArray(list) ? list.map((b: Record<string, unknown>) => ({ ...b, assetId: b.assetId ? assetMap.get(String(b.assetId)) : undefined })) : []);
      const equations = Array.isArray(a.equations)
        ? (a.equations as { id: string; latex?: string; mathml?: string; display?: boolean }[]).flatMap((e) => {
            if (!/^[A-Za-z0-9_-]{1,40}$/.test(e.id)) return [];
            if (e.latex) {
              const { mathml } = latexToMathml(e.latex, !!e.display);
              return mathml ? [{ id: e.id, latex: e.latex, display: !!e.display, mathml }] : [];
            }
            const mathml = String(e.mathml ?? "");
            return /^<math[\s>]/.test(mathml) && !/<script|on\w+=|javascript:/i.test(mathml) ? [{ id: e.id, latex: "", display: !!e.display, mathml }] : [];
          })
        : [];
      article.set({
        authors: AuthorsSchema.catch([]).parse(a.authors),
        references: ReferencesSchema.catch([]).parse(a.references),
        declarations: DeclarationsSchema.catch(DeclarationsSchema.parse({})).parse(a.declarations ?? {}),
        body: BodySchema.catch([]).parse(remap(a.body)),
        blocks: BlocksSchema.catch([]).parse(remap(a.blocks)),
        footnotes: FootnotesSchema.catch([]).parse(a.footnotes),
        translation: TranslationSchema.catch(TranslationSchema.parse({})).parse(a.translation ?? {}),
        equations,
        sourceName: typeof a.sourceName === "string" ? a.sourceName.slice(0, 200) : "",
      });
      await article.save();
      let order = 0;
      for (const s of parsed.supplements.filter((x) => x.articleId === oldId)) {
        const data = Buffer.from(s.data, "base64");
        const fileId = await putFile(s.name, s.contentType, data);
        await Supplement.create({ articleId: article._id, fileId, name: s.name, label: s.label, caption: s.caption, contentType: s.contentType, size: data.length, order: order++ });
      }
      restored++;
    }
    return Response.json({ ok: true, restored, skipped: parsed.articles.length - restored });
  } catch (error) {
    if (error instanceof AccessError) return Response.json({ ok: false, error: error.message }, { status: 400 });
    console.error(error);
    return Response.json({ ok: false, error: "Restore failed." }, { status: 500 });
  }
}
