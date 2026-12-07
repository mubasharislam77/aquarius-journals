import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

type SchemaFile = { fileName: string; contents: Buffer };
export type SchemaError = { line: number | null; message: string };
export type SchemaResult = { valid: boolean; errors: SchemaError[]; ms: number; available: boolean };

const DIR = path.join(process.cwd(), "schemas", "jats-1.3-mathml3");
const MAIN = "JATS-journalpublishing1-3-mathml3.rng";
let files: Promise<SchemaFile[]> | null = null;

function loadSchema() {
  files ??= readdir(DIR).then((names) => Promise.all(names.filter((n) => n.endsWith(".rng")).map(async (n) => ({ fileName: n, contents: await readFile(path.join(DIR, n)) }))));
  return files;
}

export async function validateJats(xml: string): Promise<SchemaResult> {
  const started = Date.now();
  try {
    const all = await loadSchema();
    const schema = all.find((f) => f.fileName === MAIN);
    if (!schema) return { valid: false, errors: [], ms: 0, available: false };
    const { validateXML } = await import("xmllint-wasm");
    const result = await validateXML({
      xml: { fileName: "article.xml", contents: xml.replace(/<!DOCTYPE[^>]*>/, "") },
      extension: "relaxng",
      schema,
      preload: all.filter((f) => f !== schema),
    });
    return {
      valid: result.valid,
      errors: result.errors.filter((e) => e.loc?.lineNumber).slice(0, 50).map((e) => ({ line: e.loc?.lineNumber ?? null, message: e.message.replace(/^article\.xml:\d+:\s*/, "").replace(/\s*element \S+: Relax-NG validity error :\s*/i, "") })),
      ms: Date.now() - started,
      available: true,
    };
  } catch (error) {
    console.error("Schema validation failed to run", error);
    return { valid: false, errors: [], ms: Date.now() - started, available: false };
  }
}
