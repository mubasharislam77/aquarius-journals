import "server-only";
import { prettyXml, toJats } from "@/lib/export/jats";
import { toHtmlGalley } from "@/lib/export/html";
import { dataUri, type ExportBundle } from "@/lib/export/load";
import { figureFile, supplementFile } from "@/lib/export/shared";
import type { SupplementDTO } from "@/lib/types";
import { translationOf } from "@/lib/rtl";
import { scriptsUsed } from "@/lib/export/rtl";
import { galleyFontFaces } from "@/lib/export/fonts";

export function generatedXml(b: ExportBundle) {
  return prettyXml(toJats(b.article, b.journal, { assetTypes: b.assetTypes, supplements: b.supplements }));
}

export function articleXml(b: ExportBundle) {
  return b.article.xmlSource.enabled && b.article.xmlSource.xml.trim() ? b.article.xmlSource.xml : generatedXml(b);
}

export type GalleyMode = "online" | "standalone" | "package";

export function galleyHtml(b: ExportBundle, mode: GalleyMode) {
  const index = new Map(b.supplements.map((s, i) => [s.id, i]));
  const figureIds = new Map<string, string>();
  let n = 0;
  for (const block of b.article.body) if (block.role === "image" && block.assetId) figureIds.set(block.assetId, `fig-${++n}`);
  const asset = (assetId: string) => {
    if (mode === "online") return `/api/assets/${assetId}`;
    if (mode === "package") return figureFile(figureIds.get(assetId) ?? assetId, b.assetTypes.get(assetId) ?? "image/png");
    const a = b.assets.get(assetId);
    return a ? dataUri(a.contentType, a.data) : "";
  };
  const supplementHref = (s: SupplementDTO) => (mode === "package" ? supplementFile(s, index.get(s.id) ?? 0) : `/api/supplements/${s.id}`);
  const logoSrc = b.journal.hasLogo ? (mode === "online" ? `/api/journals/${b.journal.id}/logo?v=${b.journal.logoVersion}` : b.logo ? (mode === "package" ? `logo.${b.logo.contentType.split("/")[1]?.replace("jpeg", "jpg").replace("svg+xml", "svg") ?? "png"}` : dataUri(b.logo.contentType, b.logo.data)) : undefined) : undefined;
  const fontFaces = galleyFontFaces(scriptsUsed(b.article.language, translationOf(b.article)?.language));
  return toHtmlGalley(b.article, b.journal, asset, { supplements: b.supplements, supplementHref, logoSrc, fontFaces });
}

export const GALLEY_CSP = "default-src 'none'; img-src 'self' data: https://crossmark-cdn.crossref.org; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'self'";

export function slugify(title: string) {
  return (title || "article").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "article";
}
