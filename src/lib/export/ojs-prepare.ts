import "server-only";
import type { ExportBundle } from "@/lib/export/load";
import { articleXml, galleyHtml, slugify } from "@/lib/export/build";
import { readFileBuffer } from "@/lib/files";
import { crossrefProblems, crossrefXml, crossrefTimestamp, type CrossrefIssue, type CrossrefItem } from "@/lib/export/crossref";
import { nativeArticleDocument, nativeIssueDocument, ojsProblems, type NativeArticle, type NativeFile, type NativeIssue, type NativeOptions } from "@/lib/export/ojs-native";
import { articleUrlPath, normalizeDoi } from "@/lib/export/ojs-common";
import { crossrefHead, nativeOptions, resourceUrlFor } from "@/lib/export/ojs-settings";
import type { IntegrationView, OjsVersionName } from "@/lib/export/ojs-types";
import type { ScopeData } from "@/lib/export/ojs-scope";

export async function nativeFiles(b: ExportBundle, genre: string): Promise<NativeFile[]> {
  const name = slugify(b.article.title);
  const files: NativeFile[] = [
    { name: `${name}.html`, label: "HTML", mime: "text/html", genre, data: Buffer.from(galleyHtml(b, "standalone"), "utf8"), galley: true },
    { name: `${name}.xml`, label: "JATS XML", mime: "application/xml", genre, data: Buffer.from(articleXml(b), "utf8"), galley: true },
  ];
  for (const s of b.supplements) {
    files.push({ name: s.name, label: s.label || s.name, mime: s.contentType || "application/octet-stream", genre: "Other", data: await readFileBuffer(s.fileId), galley: true });
  }
  return files;
}

function crossrefIssue(data: ScopeData): CrossrefIssue | undefined {
  const i = data.issue;
  return i ? { volume: i.volume, issue: i.issue, year: i.year, published: i.published, title: i.title } : undefined;
}

function nativeIssue(data: ScopeData): NativeIssue | undefined {
  const i = data.issue;
  return i ? { volume: i.volume, number: i.issue, year: i.year, title: i.title, published: i.published } : undefined;
}

export function crossrefPlan(data: ScopeData, view: IntegrationView, fallbackEmail: string, urls: Record<string, string> = {}) {
  const items: CrossrefItem[] = data.bundles.map((b) => ({ article: b.article, resourceUrl: resourceUrlFor(view, b.article, urls[b.article.id]) }));
  const head = crossrefHead(view, data.journal, fallbackEmail);
  const issue = crossrefIssue(data);
  const problems = crossrefProblems({ journal: data.journal, head, items, issue });
  return {
    problems,
    items,
    dois: items.map((i) => normalizeDoi(i.article.doi)).filter(Boolean),
    build: (batchId: string) => crossrefXml({ journal: data.journal, head: { ...head, batchId, timestamp: crossrefTimestamp() }, items, issue }),
  };
}

export function batchIdFor(data: ScopeData) {
  return `aq-${data.scope}-${data.id.slice(-8)}-${Date.now().toString(36)}`;
}

export function ojsPlan(data: ScopeData, view: IntegrationView, version?: OjsVersionName) {
  const options: NativeOptions = nativeOptions(view, data.journal, version);
  const issue = nativeIssue(data);
  const shells: NativeArticle[] = data.bundles.map((b) => ({ article: b.article, journal: data.journal, files: [], urlPath: articleUrlPath(b.article) }));
  return {
    options,
    problems: ojsProblems(shells, options, issue),
    async build() {
      const items: NativeArticle[] = [];
      for (const [i, b] of data.bundles.entries()) items.push({ ...shells[i], files: await nativeFiles(b, options.genre) });
      return issue ? nativeIssueDocument(issue, items, options) : nativeArticleDocument(items[0], options);
    },
  };
}
