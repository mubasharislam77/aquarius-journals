import "server-only";
import type { ExportBundle } from "@/lib/export/load";
import { dirFor, translationOf, type Script } from "@/lib/rtl";
import { rtlGalleyCss, scriptsUsed } from "@/lib/export/rtl";
import { galleyFontFaces } from "@/lib/export/fonts";

type Part = { id: string; lang: string; dir: "rtl" | "ltr"; scripts: Exclude<Script, "latin">[]; rtl: string; css: string };

const scope = (css: string, id: string) => css.replace(/(^|[\s,}])body(?=[\s{,.:[])/g, `$1#${id}`);

export function articleStyle(b: ExportBundle, html: string, id: string): Part {
  const lang = b.article.language || "en";
  const trans = translationOf(b.article)?.language;
  const scripts = scriptsUsed(lang, trans);
  const rtl = rtlGalleyCss(lang, trans, b.journal.template === "classic");
  const faces = galleyFontFaces(scripts);
  let css = html.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? "";
  if (faces) css = css.replace(faces, "");
  if (rtl) css = css.replace(rtl, "");
  return { id, lang, dir: dirFor(lang), scripts, rtl: rtl ? scope(rtl, id) : "", css };
}

export function issueCss(parts: Part[]) {
  const scripts = [...new Set(parts.flatMap((p) => p.scripts))];
  return [parts[0]?.css ?? "", galleyFontFaces(scripts), ...parts.map((p) => p.rtl)].join("\n");
}

export function issueFontFaces(langs: string[]) {
  return galleyFontFaces([...new Set(langs.flatMap((l) => scriptsUsed(l)))]);
}
