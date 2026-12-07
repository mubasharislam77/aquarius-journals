import "server-only";
import JSZip from "jszip";
import type { ExportBundle } from "@/lib/export/load";
import { articleXml, galleyHtml } from "@/lib/export/build";
import { extFor, figureFile, supplementFile } from "@/lib/export/shared";
import { readFileBuffer } from "@/lib/files";

export async function articleZip(b: ExportBundle, folder = "") {
  const zip = new JSZip();
  const root = folder ? zip.folder(folder)! : zip;
  root.file("article.xml", articleXml(b));
  root.file("article.html", galleyHtml(b, "package"));
  const figures: string[] = [];
  let n = 0;
  for (const block of b.article.body) {
    if (block.role !== "image" || !block.assetId) continue;
    n++;
    const asset = b.assets.get(block.assetId);
    if (!asset) continue;
    const path = figureFile(`fig-${n}`, asset.contentType);
    root.file(path, asset.data);
    figures.push(path);
  }
  const supplements: string[] = [];
  for (const [i, s] of b.supplements.entries()) {
    const path = supplementFile(s, i);
    root.file(path, await readFileBuffer(s.fileId));
    supplements.push(path);
  }
  if (b.logo) root.file(`logo.${extFor(b.logo.contentType)}`, b.logo.data);
  root.file(
    "manifest.json",
    JSON.stringify(
      {
        generator: "Aquarius",
        generatedAt: new Date().toISOString(),
        journal: { name: b.journal.name, issnOnline: b.journal.issnOnline, issnPrint: b.journal.issnPrint },
        article: { title: b.article.title, doi: b.article.doi, volume: b.article.volume, issue: b.article.issue, pages: [b.article.fpage, b.article.lpage].filter(Boolean).join("-") || b.article.elocationId },
        xml: { file: "article.xml", standard: "JATS 1.3 Journal Publishing with MathML 3", handEdited: b.article.xmlSource.enabled },
        files: { html: "article.html", figures, supplements },
      },
      null,
      2,
    ),
  );
  return zip;
}
