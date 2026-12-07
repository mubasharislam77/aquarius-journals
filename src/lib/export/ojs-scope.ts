import "server-only";
import { isObjectId } from "@/lib/db";
import { Article, Issue, Journal } from "@/lib/models";
import { toIssueDTO, toJournalDTO } from "@/lib/dto";
import { issueLabel, placements } from "@/lib/issues";
import { loadExport, type ExportBundle } from "@/lib/export/load";
import type { PublishScope } from "@/lib/export/ojs-types";
import type { Permission } from "@/lib/permissions";
import type { IssueDTO, JournalDTO } from "@/lib/types";
import { AccessError, requireArticle, requireJournalMember } from "@/app/actions/access";

export type ScopeData = {
  scope: PublishScope;
  id: string;
  userId: string;
  journalId: string;
  journal: JournalDTO;
  bundles: ExportBundle[];
  issue?: IssueDTO;
  label: string;
};

export async function loadScope(scope: PublishScope, id: string, action: Permission, withData = false): Promise<ScopeData> {
  if (scope === "article") {
    const { userId, article } = await requireArticle(id, action);
    const bundle = await loadExport(article, userId, withData);
    return { scope, id, userId, journalId: bundle.journal.id, journal: bundle.journal, bundles: [bundle], label: bundle.article.title || "Untitled article" };
  }
  if (!isObjectId(id)) throw new AccessError("Issue not found.");
  const doc = await Issue.findById(id).lean();
  if (!doc) throw new AccessError("Issue not found.");
  const { userId } = await requireJournalMember(doc.journalId.toString(), action);
  const issue = toIssueDTO(doc as never);
  const placed = placements(issue);
  const docs = await Article.find({ _id: { $in: placed.map((p) => p.articleId) }, journalId: doc.journalId });
  const byId = new Map(docs.map((d) => [d._id.toString(), d]));
  const bundles: ExportBundle[] = [];
  for (const p of placed) {
    const article = byId.get(p.articleId);
    if (!article) continue;
    const bundle = await loadExport(article, userId, withData);
    bundle.article = { ...bundle.article, volume: issue.volume, issue: issue.issue, fpage: p.fpage, lpage: p.lpage, elocationId: p.elocationId, published: issue.published || bundle.article.published };
    bundles.push(bundle);
  }
  const journal = bundles[0]?.journal ?? (await journalFor(doc.journalId.toString(), userId));
  return { scope, id, userId, journalId: doc.journalId.toString(), journal, bundles, issue, label: issueLabel(issue) };
}

async function journalFor(journalId: string, userId: string) {
  const doc = await Journal.findById(journalId).select("-logo.data").lean();
  if (!doc) throw new AccessError("Journal not found.");
  return toJournalDTO(doc as never, userId);
}
