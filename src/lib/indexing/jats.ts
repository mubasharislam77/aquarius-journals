import "server-only";
import { Article } from "@/lib/models";
import { loadExport } from "@/lib/export/load";
import { articleXml } from "@/lib/export/build";
import { validateJats } from "@/lib/checks/schema";

export type JatsSample = { checked: number; valid: number; available: boolean };

export async function jatsSample(journalId: string, userId: string, limit = 5): Promise<JatsSample> {
  const published = await Article.exists({ journalId, status: "published" });
  const docs = await Article.find(published ? { journalId, status: "published" } : { journalId, status: { $in: ["ready", "production"] } })
    .sort({ updatedAt: -1 })
    .limit(limit);
  let valid = 0;
  let available = true;
  for (const doc of docs) {
    const result = await validateJats(articleXml(await loadExport(doc, userId)));
    if (!result.available) available = false;
    if (result.valid) valid++;
  }
  return { checked: docs.length, valid, available };
}
