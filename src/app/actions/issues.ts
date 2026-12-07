"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import * as z from "zod";
import { isObjectId } from "@/lib/db";
import { Article, Asset, Issue } from "@/lib/models";
import { toArticleDTO, toIssueDTO } from "@/lib/dto";
import { estimatePages, placements } from "@/lib/issues";
import { summarizeArticles } from "@/lib/dal";
import { AccessError, guard, requireJournalMember, type ActionResult } from "@/app/actions/access";
import { applyImport } from "@/app/actions/articles";
import { recordActivity } from "@/lib/models/activity";

const IssueSchema = z.object({
  title: z.string().trim().max(300).default(""),
  volume: z.string().trim().max(20).default(""),
  issue: z.string().trim().max(20).default(""),
  year: z.string().trim().regex(/^(\d{4})?$/, { error: "Use a four-digit year." }).default(""),
  published: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/).default(""),
  startPage: z.coerce.number().int().min(1).max(100000).default(1),
  numbering: z.enum(["pages", "elocation"]).default("pages"),
  elocationPrefix: z.string().trim().max(10).default("e"),
  articles: z.array(z.object({ articleId: z.string().regex(/^[a-f0-9]{24}$/), pages: z.coerce.number().int().min(1).max(2000) })).max(300).default([]),
});

async function ownIssue(issueId: string) {
  if (!isObjectId(issueId)) throw new AccessError("Issue not found.");
  const issue = await Issue.findById(issueId);
  if (!issue) throw new AccessError("Issue not found.");
  const { userId } = await requireJournalMember(issue.journalId.toString(), "issue.manage");
  return { issue, userId };
}

export async function createIssue(journalId: string) {
  let id = "";
  const result = await guard(async () => {
    const { journal } = await requireJournalMember(journalId, "issue.manage");
    const last = await Issue.findOne({ journalId: journal._id }).sort({ createdAt: -1 }).lean();
    const year = String(new Date().getFullYear());
    const issue = await Issue.create({
      journalId: journal._id,
      volume: last?.volume ?? "1",
      issue: last ? String((Number(last.issue) || 0) + 1) : "1",
      year,
      startPage: 1,
    });
    id = issue._id.toString();
  });
  if (!result.ok) return result;
  redirect(`/journals/${journalId}/issues/${id}`);
}

export async function saveIssue(issueId: string, data: unknown): Promise<ActionResult> {
  return guard(async () => {
    const { issue } = await ownIssue(issueId);
    const parsed = IssueSchema.safeParse(data);
    if (!parsed.success) throw new AccessError(parsed.error.issues[0]?.message ?? "Check the issue settings.");
    const ids = parsed.data.articles.map((a) => a.articleId);
    if (new Set(ids).size !== ids.length) throw new AccessError("An article appears twice.");
    const owned = await Article.countDocuments({ _id: { $in: ids }, journalId: issue.journalId });
    if (owned !== ids.length) throw new AccessError("Some articles don’t belong to this journal.");
    const clash = await Issue.findOne({ _id: { $ne: issue._id }, journalId: issue.journalId, "articles.articleId": { $in: ids } }).select("volume issue").lean();
    if (clash) throw new AccessError(`An article is already in Vol. ${clash.volume} No. ${clash.issue}. Remove it there first.`);
    issue.set(parsed.data);
    await issue.save();
  });
}

export async function applyIssue(issueId: string): Promise<ActionResult> {
  const result = await guard(async () => {
    const { issue } = await ownIssue(issueId);
    const dto = toIssueDTO(issue.toObject() as never);
    for (const p of placements(dto)) {
      await Article.updateOne(
        { _id: p.articleId, journalId: issue.journalId },
        { $set: { volume: dto.volume, issue: dto.issue, fpage: p.fpage, lpage: p.lpage, elocationId: p.elocationId, ...(dto.published ? { published: dto.published } : {}) } },
      );
    }
  });
  if (result.ok) refresh();
  return result;
}

export async function setIssueStatus(issueId: string, status: "planning" | "published"): Promise<ActionResult> {
  const result = await guard(async () => {
    const { issue, userId } = await ownIssue(issueId);
    issue.set({ status });
    await issue.save();
    if (status === "published") {
      const ids = issue.articles.map((a) => a.articleId);
      await Article.updateMany({ _id: { $in: ids }, journalId: issue.journalId }, { $set: { status: "published" } });
      for (const articleId of ids) await recordActivity({ journalId: issue.journalId, articleId, actorId: userId, kind: "publish", data: { issue: `Vol. ${issue.volume} No. ${issue.issue}` } });
    }
  });
  if (result.ok) refresh();
  return result;
}

export async function deleteIssue(issueId: string) {
  let journalId = "";
  const result = await guard(async () => {
    const { issue } = await ownIssue(issueId);
    journalId = issue.journalId.toString();
    await issue.deleteOne();
  });
  if (!result.ok) return result;
  redirect(`/journals/${journalId}/issues`);
}

type BatchResult<T> = ({ ok: true } & T) | { ok: false; error: string };

async function batch<T>(fn: () => Promise<T>): Promise<BatchResult<T>> {
  try {
    return { ok: true, ...(await fn()) };
  } catch (error) {
    if (error instanceof AccessError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "Something went wrong. Try again." };
  }
}

async function issueArticle(issueId: string, articleId: string) {
  const { issue } = await ownIssue(issueId);
  if (!isObjectId(articleId)) throw new AccessError("Article not found.");
  const article = await Article.findOne({ _id: articleId, journalId: issue.journalId });
  if (!article) throw new AccessError("Article not found.");
  return { issue, article };
}

export async function createIssueArticle(issueId: string) {
  return batch(async () => {
    const { issue } = await ownIssue(issueId);
    const { userId, journal } = await requireJournalMember(issue.journalId.toString(), "article.create");
    const article = await Article.create({ journalId: journal._id, createdBy: userId, license: journal.license, language: journal.language });
    return { articleId: article._id.toString() };
  });
}

export async function finishIssueImport(issueId: string, articleId: string) {
  return batch(async () => {
    const { issue, article } = await issueArticle(issueId, articleId);
    const blocks = toArticleDTO(article.toObject() as never).blocks;
    if (!blocks.length) throw new AccessError("No text was found in that file.");
    const applied = await applyImport(articleId, blocks);
    if (!applied.ok) throw new AccessError(applied.error);
    const [summary] = await summarizeArticles({ _id: article._id }, 1);
    const pages = estimatePages(summary?.words ?? 0, summary?.references ?? 0);
    await Issue.updateOne({ _id: issue._id, "articles.articleId": { $ne: article._id } }, { $push: { articles: { articleId: article._id, pages } } });
    return { pages, title: summary?.title ?? "" };
  });
}

export async function discardIssueArticle(issueId: string, articleId: string): Promise<ActionResult> {
  return guard(async () => {
    const { article } = await issueArticle(issueId, articleId);
    if (article.body.length || article.title) return;
    if (await Issue.exists({ "articles.articleId": article._id })) return;
    await Asset.deleteMany({ articleId: article._id });
    await article.deleteOne();
  });
}
