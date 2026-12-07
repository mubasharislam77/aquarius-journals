"use server";

import { refresh } from "next/cache";
import { parseSnapshot } from "@/lib/snapshot";
import { AccessError, guard, requireArticle, type ActionResult } from "@/app/actions/access";

export async function importSnapshot(articleId: string, raw: unknown): Promise<ActionResult> {
  const result = await guard(async () => {
    const { article } = await requireArticle(articleId);
    const parsed = parseSnapshot(raw);
    if (!parsed.ok) throw new AccessError(`Check the details file. ${parsed.error}`);
    const { details, authors, declarations } = parsed.snapshot;
    const current = (article.toObject().declarations ?? {}) as Record<string, string>;
    article.set({
      ...details,
      ...(authors ? { authors } : {}),
      ...(declarations ? { declarations: { ...current, ...declarations } } : {}),
    });
    await article.save();
  });
  if (result.ok) refresh();
  return result;
}
