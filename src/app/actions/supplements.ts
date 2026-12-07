"use server";

import * as z from "zod";
import { isObjectId } from "@/lib/db";
import { Supplement } from "@/lib/models";
import { deleteFile } from "@/lib/files";
import { AccessError, guard, requireArticle, type ActionResult } from "@/app/actions/access";

const Meta = z.object({ label: z.string().trim().max(200), caption: z.string().trim().max(2000) });

async function own(id: string) {
  if (!isObjectId(id)) throw new AccessError("File not found.");
  const sup = await Supplement.findById(id);
  if (!sup) throw new AccessError("File not found.");
  await requireArticle(sup.articleId.toString());
  return sup;
}

export async function updateSupplement(id: string, meta: unknown): Promise<ActionResult> {
  return guard(async () => {
    const parsed = Meta.safeParse(meta);
    if (!parsed.success) throw new AccessError("Check the label and caption.");
    const sup = await own(id);
    sup.set(parsed.data);
    await sup.save();
  });
}

export async function deleteSupplement(id: string): Promise<ActionResult> {
  return guard(async () => {
    const sup = await own(id);
    await deleteFile(sup.fileId);
    await sup.deleteOne();
  });
}

export async function reorderSupplements(articleId: string, ids: unknown): Promise<ActionResult> {
  return guard(async () => {
    const { article } = await requireArticle(articleId);
    const list = z.array(z.string().regex(/^[a-f0-9]{24}$/)).max(50).parse(ids);
    await Supplement.bulkWrite(list.map((id, order) => ({ updateOne: { filter: { _id: id, articleId: article._id }, update: { $set: { order } } } })));
  });
}
