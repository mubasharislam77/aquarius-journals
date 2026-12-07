import "server-only";
import type { ArticleDTO, BodyBlock, IssueDTO, JournalDTO, SupplementDTO } from "@/lib/types";

type AnyDoc = Record<string, unknown> & { _id: { toString(): string } };

const str = (value: unknown) => (typeof value === "string" ? value : "");

function plain<T>(value: unknown): T {
  return JSON.parse(JSON.stringify(value ?? null)) as T;
}

export function toJournalDTO(doc: AnyDoc, userId: string): JournalDTO {
  const members = plain<{ userId: string; role: JournalDTO["role"] }[]>(doc.members) ?? [];
  const member = members.find((m) => m.userId === userId);
  return {
    id: doc._id.toString(),
    name: str(doc.name),
    abbreviation: str(doc.abbreviation),
    publisher: str(doc.publisher),
    issnPrint: str(doc.issnPrint),
    issnOnline: str(doc.issnOnline),
    doiPrefix: str(doc.doiPrefix),
    citationStyle: (str(doc.citationStyle) || "apa") as JournalDTO["citationStyle"],
    license: str(doc.license),
    language: str(doc.language) || "en",
    accent: str(doc.accent) || "#0e7490",
    homepage: str(doc.homepage),
    refDisplay: (str(doc.refDisplay) || "structured") as JournalDTO["refDisplay"],
    template: (str(doc.template) || "scholarly") as JournalDTO["template"],
    crossmark: doc.crossmark === true,
    hasLogo: Boolean((doc.logo as { contentType?: string } | undefined)?.contentType),
    logoVersion: String(((doc.logo as { updatedAt?: Date } | undefined)?.updatedAt as Date | undefined)?.valueOf?.() ?? ""),
    role: member?.role ?? "viewer",
  };
}

export function toIssueDTO(doc: AnyDoc): IssueDTO {
  const d = plain<Record<string, unknown>>(doc);
  return {
    id: doc._id.toString(),
    journalId: str(d.journalId),
    title: str(d.title),
    volume: str(d.volume),
    issue: str(d.issue),
    year: str(d.year),
    published: str(d.published),
    startPage: Number(d.startPage ?? 1) || 1,
    numbering: d.numbering === "elocation" ? "elocation" : "pages",
    elocationPrefix: str(d.elocationPrefix),
    status: d.status === "published" ? "published" : "planning",
    articles: ((d.articles as { articleId: string; pages: number }[]) ?? []).map((a) => ({ articleId: String(a.articleId), pages: Number(a.pages) || 1 })),
    updatedAt: str(d.updatedAt),
  };
}

export function toArticleDTO(doc: AnyDoc): ArticleDTO {
  const d = plain<Record<string, unknown>>(doc);
  const decl = (d.declarations ?? {}) as Record<string, unknown>;
  const tr = (d.translation ?? {}) as Record<string, unknown>;
  return {
    id: doc._id.toString(),
    journalId: str(d.journalId),
    status: (str(d.status) || "draft") as ArticleDTO["status"],
    assigneeId: d.assigneeId ? str(d.assigneeId) : null,
    dueDate: d.dueDate ? str(d.dueDate) : null,
    title: str(d.title),
    subtitle: str(d.subtitle),
    abstract: str(d.abstract),
    keywords: (d.keywords as string[]) ?? [],
    translation: { language: str(tr.language), title: str(tr.title), abstract: str(tr.abstract), keywords: (tr.keywords as string[]) ?? [] },
    articleType: (str(d.articleType) || "research-article") as ArticleDTO["articleType"],
    language: str(d.language) || "en",
    doi: str(d.doi),
    volume: str(d.volume),
    issue: str(d.issue),
    fpage: str(d.fpage),
    lpage: str(d.lpage),
    elocationId: str(d.elocationId),
    received: str(d.received),
    accepted: str(d.accepted),
    published: str(d.published),
    license: str(d.license),
    authors: (d.authors as ArticleDTO["authors"]) ?? [],
    declarations: {
      contributions: str(decl.contributions),
      conflicts: str(decl.conflicts),
      funding: str(decl.funding),
      dataAvailability: str(decl.dataAvailability),
      ethics: str(decl.ethics),
      consent: str(decl.consent),
      aiDisclosure: str(decl.aiDisclosure),
      acknowledgements: str(decl.acknowledgements),
    },
    blocks: (d.blocks as ArticleDTO["blocks"]) ?? [],
    body: (d.body as BodyBlock[]) ?? [],
    references: (d.references as ArticleDTO["references"]) ?? [],
    equations: (d.equations as ArticleDTO["equations"]) ?? [],
    footnotes: (d.footnotes as ArticleDTO["footnotes"]) ?? [],
    importWarnings: (d.importWarnings as string[]) ?? [],
    xmlSource: {
      enabled: (d.xmlSource as { enabled?: boolean } | undefined)?.enabled === true,
      xml: str((d.xmlSource as { xml?: string } | undefined)?.xml),
      editedAt: (d.xmlSource as { editedAt?: string } | undefined)?.editedAt ?? null,
    },
    sourceName: str(d.sourceName),
    importedAt: d.importedAt ? str(d.importedAt) : null,
    updatedAt: str(d.updatedAt),
  };
}

export function toSupplementDTO(doc: AnyDoc): SupplementDTO {
  const d = doc as Record<string, unknown>;
  return {
    id: String(d._id),
    name: String(d.name ?? ""),
    label: String(d.label ?? ""),
    caption: String(d.caption ?? ""),
    contentType: String(d.contentType ?? "application/octet-stream"),
    size: Number(d.size ?? 0),
    createdAt: d.createdAt instanceof Date ? d.createdAt.toISOString() : String(d.createdAt ?? ""),
  };
}
