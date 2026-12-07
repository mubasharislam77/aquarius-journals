import "server-only";
import { cache } from "react";
import { PROGRESS_PROJECTION, progressPercent, stepsDone, type ProgressInput } from "@/lib/progress";
import { notFound, redirect } from "next/navigation";
import mongoose from "mongoose";
import { connectDb, isObjectId } from "@/lib/db";
import { Article, Issue, Journal, Supplement, User } from "@/lib/models";
import { readSessionUserId } from "@/lib/session";
import { toArticleDTO, toIssueDTO, toJournalDTO, toSupplementDTO } from "@/lib/dto";
import type { ArticleDTO, JournalDTO } from "@/lib/types";
import { loadExport } from "@/lib/export/load";

export type CurrentUser = { id: string; name: string; email: string };

export const getCurrentUser = cache(async function getCurrentUser(): Promise<CurrentUser | null> {
  const userId = await readSessionUserId();
  if (!userId || !isObjectId(userId)) return null;
  await connectDb();
  const user = await User.findById(userId).select("name email").lean();
  if (!user) return null;
  return { id: user._id.toString(), name: user.name, email: user.email };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function listJournals(): Promise<(JournalDTO & { articleCount: number })[]> {
  const user = await requireUser();
  const journals = await Journal.find({ "members.userId": user.id }).select("-logo.data").sort({ updatedAt: -1 }).lean();
  const counts = await Article.aggregate<{ _id: unknown; n: number }>([
    { $match: { journalId: { $in: journals.map((j) => j._id) } } },
    { $group: { _id: "$journalId", n: { $sum: 1 } } },
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c.n]));
  return journals.map((j) => ({
    ...toJournalDTO(j as never, user.id),
    articleCount: byId.get(j._id.toString()) ?? 0,
  }));
}

export const getJournal = cache(async function getJournal(journalId: string): Promise<{ user: CurrentUser; journal: JournalDTO }> {
  const user = await requireUser();
  if (!isObjectId(journalId)) notFound();
  const journal = await Journal.findOne({ _id: journalId, "members.userId": user.id }).select("-logo.data").lean();
  if (!journal) notFound();
  return { user, journal: toJournalDTO(journal as never, user.id) };
});

export async function listArticles(journalId: string) {
  const { journal } = await getJournal(journalId);
  const articles = await Article.find({ journalId: journal.id })
    .select("title status articleType authors volume issue updatedAt sourceName")
    .sort({ updatedAt: -1 })
    .lean();
  return articles.map((a) => ({
    id: a._id.toString(),
    title: a.title,
    status: a.status as ArticleDTO["status"],
    articleType: a.articleType as ArticleDTO["articleType"],
    authors: a.authors.map((p) => [p.given, p.surname].filter(Boolean).join(" ")).filter(Boolean),
    volume: a.volume,
    issue: a.issue,
    sourceName: a.sourceName,
    updatedAt: (a.updatedAt as Date).toISOString(),
  }));
}

export async function listRecentArticles(limit = 6) {
  const user = await requireUser();
  const journals = await Journal.find({ "members.userId": user.id }).select("name").lean();
  const names = new Map(journals.map((j) => [j._id.toString(), j.name]));
  const articles = await Article.find({ journalId: { $in: journals.map((j) => j._id) } })
    .select("title status journalId updatedAt")
    .sort({ updatedAt: -1 })
    .limit(limit)
    .lean();
  return articles.map((a) => ({
    id: a._id.toString(),
    title: a.title,
    status: a.status as ArticleDTO["status"],
    journalName: names.get(a.journalId.toString()) ?? "",
    updatedAt: (a.updatedAt as Date).toISOString(),
  }));
}

export const getArticle = cache(async function getArticle(articleId: string): Promise<{ user: CurrentUser; article: ArticleDTO; journal: JournalDTO }> {
  const user = await requireUser();
  if (!isObjectId(articleId)) notFound();
  const article = await Article.findById(articleId).lean();
  if (!article) notFound();
  const journal = await Journal.findOne({ _id: article.journalId, "members.userId": user.id }).select("-logo.data").lean();
  if (!journal) notFound();
  return { user, article: toArticleDTO(article as never), journal: toJournalDTO(journal as never, user.id) };
});

export async function listSupplements(articleId: string) {
  const sups = await Supplement.find({ articleId }).sort({ order: 1, createdAt: 1 }).lean();
  return sups.map((s) => toSupplementDTO(s as never));
}

export async function getArticleBundle(articleId: string, withData = false) {
  const { user } = await getArticle(articleId);
  const doc = await Article.findById(articleId);
  if (!doc) notFound();
  return { user, bundle: await loadExport(doc, user.id, withData) };
}

type Summary = ProgressInput & { _id: { toString(): string }; status: ArticleDTO["status"]; assigneeId?: { toString(): string } | null; dueDate?: Date | null; journalId: { toString(): string }; updatedAt: Date; articleType: ArticleDTO["articleType"]; volume: string; issue: string; fpage?: string; lpage?: string; elocationId?: string; published?: string; sourceName: string; authorNames: string[]; declarations?: { conflicts?: string; funding?: string } };

export type ArticleSummary = {
  id: string;
  title: string;
  status: ArticleDTO["status"];
  assigneeId: string | null;
  dueDate: string | null;
  journalId: string;
  articleType: ArticleDTO["articleType"];
  volume: string;
  issue: string;
  fpage: string;
  lpage: string;
  elocationId: string;
  published: string;
  authors: string[];
  words: number;
  references: number;
  progress: number;
  done: ReturnType<typeof stepsDone>;
  updatedAt: string;
};

function toSummary(a: Summary): ArticleSummary {
  const input: ProgressInput = { ...a, title: a.title ?? "", abstract: a.abstract ?? "", conflicts: a.declarations?.conflicts ?? "", funding: a.declarations?.funding ?? "" };
  return {
    id: a._id.toString(),
    title: a.title ?? "",
    status: a.status,
    assigneeId: a.assigneeId ? a.assigneeId.toString() : null,
    dueDate: a.dueDate ? new Date(a.dueDate).toISOString() : null,
    journalId: a.journalId.toString(),
    articleType: a.articleType,
    volume: a.volume ?? "",
    issue: a.issue ?? "",
    fpage: a.fpage ?? "",
    lpage: a.lpage ?? "",
    elocationId: a.elocationId ?? "",
    published: a.published ?? "",
    authors: (a.authorNames ?? []).filter(Boolean),
    words: a.body ? a.words : 0,
    references: a.references,
    progress: progressPercent(input),
    done: stepsDone(input),
    updatedAt: new Date(a.updatedAt).toISOString(),
  };
}

export async function summarizeArticles(match: Record<string, unknown>, limit = 500) {
  const rows = await Article.aggregate<Summary>([{ $match: match }, { $sort: { updatedAt: -1 } }, { $limit: limit }, { $project: PROGRESS_PROJECTION }]);
  return rows.map(toSummary);
}

export async function dashboardData() {
  const user = await requireUser();
  const journals = await Journal.find({ "members.userId": user.id }).select("-logo.data").sort({ updatedAt: -1 }).lean();
  const articles = await summarizeArticles({ journalId: { $in: journals.map((j) => j._id) } });
  return { user, journals: journals.map((j) => toJournalDTO(j as never, user.id)), articles };
}

export const journalArticles = cache(async function journalArticles(journalId: string) {
  const { journal } = await getJournal(journalId);
  return { journal, articles: await summarizeArticles({ journalId: new mongoose.Types.ObjectId(journal.id) }) };
});

export const articleProgress = cache(async (articleId: string) => {
  const [row] = await summarizeArticles({ _id: new mongoose.Types.ObjectId(articleId) }, 1);
  return row ?? null;
});

export async function listIssues(journalId: string) {
  const { journal } = await getJournal(journalId);
  const issues = await Issue.find({ journalId: journal.id }).sort({ year: -1, volume: -1, issue: -1, createdAt: -1 }).lean();
  return { journal, issues: issues.map((i) => toIssueDTO(i as never)) };
}

export async function getIssue(journalId: string, issueId: string) {
  const { journal, articles } = await journalArticles(journalId);
  if (!isObjectId(issueId)) notFound();
  const doc = await Issue.findOne({ _id: issueId, journalId: journal.id }).lean();
  if (!doc) notFound();
  const others = await Issue.find({ journalId: journal.id, _id: { $ne: doc._id } }).select("articles.articleId volume issue").lean();
  const taken = new Map<string, string>();
  for (const o of others) for (const a of o.articles) taken.set(a.articleId.toString(), `Vol. ${o.volume} No. ${o.issue}`);
  return { journal, issue: toIssueDTO(doc as never), articles, taken };
}
