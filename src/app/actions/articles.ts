"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import * as z from "zod";
import { Article, Asset, Supplement } from "@/lib/models";
import { deleteFile } from "@/lib/files";
import { AuthorsSchema, BlocksSchema, BodySchema, DeclarationsSchema, DetailsSchema, EquationsSchema, FootnotesSchema, ReferencesSchema } from "@/lib/schemas";
import type { Equation, Footnote } from "@/lib/types";
import { TOKEN_RE } from "@/lib/tokens";
import { latexToMathml } from "@/lib/math";
import { applyBlocks } from "@/lib/import/apply";
import { AccessError, guard, requireArticle, requireJournalMember, type ActionResult } from "@/app/actions/access";
import { recordActivity } from "@/lib/models/activity";

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new AccessError(`Check ${issue?.path.join(".") || "the form"}: ${issue?.message ?? "invalid value"}.`);
  }
  return result.data;
}

function referencedTokens(htmlParts: string[]) {
  const ids = { m: new Set<string>(), fn: new Set<string>() };
  for (const html of htmlParts) for (const m of html.matchAll(TOKEN_RE)) ids[m[1] as "m" | "fn"].add(m[2]);
  return ids;
}

function plain<T>(list: unknown): T[] {
  return ((list as { toObject?: () => T }[]) ?? []).map((x) => (typeof x.toObject === "function" ? x.toObject() : (x as T)));
}

export async function createArticle(journalId: string) {
  let id = "";
  const result = await guard(async () => {
    const { userId, journal } = await requireJournalMember(journalId, "article.create");
    const article = await Article.create({ journalId: journal._id, createdBy: userId, license: journal.license, language: journal.language });
    id = article._id.toString();
    await recordActivity({ journalId: journal._id, articleId: article._id, actorId: userId, kind: "article.created" });
  });
  if (!result.ok) return result;
  redirect(`/articles/${id}/import`);
}

export async function deleteArticle(articleId: string) {
  let journalId = "";
  const result = await guard(async () => {
    const { article } = await requireArticle(articleId, "article.delete");
    journalId = article.journalId.toString();
    await Asset.deleteMany({ articleId: article._id });
    const sups = await Supplement.find({ articleId: article._id }).select("fileId").lean();
    for (const s of sups) await deleteFile(s.fileId);
    await Supplement.deleteMany({ articleId: article._id });
    await article.deleteOne();
  });
  if (!result.ok) return result;
  redirect(`/journals/${journalId}`);
}

export async function saveBlocks(articleId: string, blocks: unknown): Promise<ActionResult> {
  return guard(async () => {
    const { article } = await requireArticle(articleId, "article.import");
    article.set({ blocks: parse(BlocksSchema, blocks) });
    await article.save();
  });
}

export async function applyImport(articleId: string, blocks: unknown): Promise<ActionResult> {
  const result = await guard(async () => {
    const { article } = await requireArticle(articleId, "article.import");
    const clean = parse(BlocksSchema, blocks);
    const applied = applyBlocks(clean);
    const used = referencedTokens(applied.body.map((b) => b.html));
    const declarations = { ...(article.toObject().declarations ?? {}) } as Record<string, string>;
    for (const [kind, text] of Object.entries(applied.declarations)) if (text && !declarations[kind]?.trim()) declarations[kind] = text;
    article.set({
      declarations,
      equations: plain<Equation>(article.equations).filter((e) => used.m.has(e.id)),
      footnotes: plain<Footnote>(article.footnotes).filter((f) => used.fn.has(f.id)),
      blocks: clean,
      body: applied.body,
      title: applied.title || article.title,
      abstract: applied.abstract || article.abstract,
      keywords: applied.keywords.length ? applied.keywords : article.keywords,
      authors: applied.authors.length ? applied.authors : article.authors,
      references: applied.references.length ? applied.references : article.references,
      status: article.status === "draft" ? "production" : article.status,
    });
    await article.save();
  });
  if (result.ok) refresh();
  return result;
}

export async function saveDetails(articleId: string, details: unknown): Promise<ActionResult> {
  return guard(async () => {
    const { article } = await requireArticle(articleId, "article.details");
    article.set(parse(DetailsSchema, details));
    await article.save();
  });
}

export async function saveAuthors(articleId: string, authors: unknown): Promise<ActionResult> {
  return guard(async () => {
    const { article } = await requireArticle(articleId);
    article.set({ authors: parse(AuthorsSchema, authors) });
    await article.save();
  });
}

export async function saveBody(articleId: string, body: unknown, extras?: { equations?: unknown; footnotes?: unknown }): Promise<ActionResult> {
  return guard(async () => {
    const { article } = await requireArticle(articleId);
    const clean = parse(BodySchema, body);
    const owned = new Set((await Asset.find({ articleId: article._id }).select("_id").lean()).map((a) => a._id.toString()));
    if (clean.some((b) => b.assetId && !owned.has(b.assetId))) throw new AccessError("An image does not belong to this article.");
    const used = referencedTokens(clean.map((b) => b.html));
    const current = new Map(plain<Equation>(article.equations).map((e) => [e.id, e]));
    let equations = [...current.values()];
    if (extras?.equations !== undefined) {
      equations = [];
      for (const eq of parse(EquationsSchema, extras.equations)) {
        const before = current.get(eq.id);
        if (eq.latex.trim() && (eq.latex !== before?.latex || eq.display !== before?.display || !before?.mathml)) {
          const { mathml, error } = latexToMathml(eq.latex, eq.display);
          if (error) throw new AccessError(`An equation has a LaTeX error: ${error}`);
          equations.push({ id: eq.id, latex: eq.latex, display: eq.display, mathml });
        } else if (before) equations.push({ ...before, display: eq.display });
      }
    }
    const footnotes = extras?.footnotes !== undefined ? parse(FootnotesSchema, extras.footnotes) : plain<Footnote>(article.footnotes);
    article.set({
      body: clean,
      equations: equations.filter((e) => used.m.has(e.id)),
      footnotes: footnotes.filter((f) => used.fn.has(f.id)),
    });
    await article.save();
  });
}

export async function previewLatex(latex: string, display: boolean) {
  if (typeof latex !== "string" || latex.length > 20000) return { mathml: "", error: "Too long" };
  return latexToMathml(latex, display === true);
}

export async function saveReferences(articleId: string, references: unknown): Promise<ActionResult> {
  return guard(async () => {
    const { article } = await requireArticle(articleId);
    article.set({ references: parse(ReferencesSchema, references) });
    await article.save();
  });
}

export async function saveDeclarations(articleId: string, declarations: unknown): Promise<ActionResult> {
  return guard(async () => {
    const { article } = await requireArticle(articleId);
    article.set({ declarations: parse(DeclarationsSchema, declarations) });
    await article.save();
  });
}
