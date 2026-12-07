"use server";

import { XMLValidator } from "fast-xml-parser";
import { validateJats, type SchemaError } from "@/lib/checks/schema";
import { generatedXml } from "@/lib/export/build";
import { loadExport } from "@/lib/export/load";
import { AccessError, guard, requireArticle, type ActionResult } from "@/app/actions/access";

const MAX = 3_000_000;

export type XmlReport = { wellFormed: boolean; valid: boolean; errors: SchemaError[]; ms: number; schemaAvailable: boolean };

export async function validateXml(articleId: string, xml: string): Promise<XmlReport | { error: string }> {
  try {
    await requireArticle(articleId, "article.check");
  } catch (e) {
    return { error: e instanceof AccessError ? e.message : "Not allowed." };
  }
  if (typeof xml !== "string" || xml.length > MAX) return { error: "The XML is too large." };
  const started = Date.now();
  const wf = XMLValidator.validate(xml.replace(/<!DOCTYPE[^>]*>/, (m) => m.replace(/[^\n]/g, "")));
  if (wf !== true) return { wellFormed: false, valid: false, errors: [{ line: wf.err.line, message: wf.err.msg }], ms: Date.now() - started, schemaAvailable: true };
  const schema = await validateJats(xml);
  return { wellFormed: true, valid: schema.valid, errors: schema.errors, ms: schema.ms, schemaAvailable: schema.available };
}

export async function regenerateXml(articleId: string): Promise<{ xml: string } | { error: string }> {
  try {
    const { userId, article } = await requireArticle(articleId, "article.check");
    return { xml: generatedXml(await loadExport(article, userId)) };
  } catch (e) {
    return { error: e instanceof AccessError ? e.message : "Couldn’t build the XML." };
  }
}

export async function saveXmlSource(articleId: string, enabled: boolean, xml: string): Promise<ActionResult> {
  return guard(async () => {
    const { article } = await requireArticle(articleId, "article.xml");
    if (typeof xml !== "string" || xml.length > MAX) throw new AccessError("The XML is too large.");
    if (enabled) {
      const wf = XMLValidator.validate(xml.replace(/<!DOCTYPE[^>]*>/, ""));
      if (wf !== true) throw new AccessError(`Fix the XML first: ${wf.err.msg} (line ${wf.err.line}).`);
    }
    article.set({ xmlSource: { enabled: enabled === true, xml, editedAt: new Date() } });
    await article.save();
  });
}
