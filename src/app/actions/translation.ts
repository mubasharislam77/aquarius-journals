"use server";

import { TranslationSchema } from "@/lib/schemas";
import { AccessError, guard, requireArticle, type ActionResult } from "@/app/actions/access";

export async function saveTranslation(articleId: string, translation: unknown): Promise<ActionResult> {
  return guard(async () => {
    const { article } = await requireArticle(articleId, "article.details");
    const result = TranslationSchema.safeParse(translation);
    if (!result.success) {
      const issue = result.error.issues[0];
      throw new AccessError(`Check ${issue?.path.join(".") || "the translation"}: ${issue?.message ?? "invalid value"}.`);
    }
    article.set({ translation: result.data });
    await article.save();
  });
}
