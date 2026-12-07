"use server";

import { refresh } from "next/cache";
import * as z from "zod";
import { isObjectId } from "@/lib/db";
import { Journal, User } from "@/lib/models";
import { Comment } from "@/lib/models/comment";
import { recordActivity } from "@/lib/models/activity";
import { canMove } from "@/lib/permissions";
import { ARTICLE_STATUSES, type ArticleStatus } from "@/lib/types";
import { AccessError, guard, memberRole, requireArticle, requireUserId, type ActionResult } from "@/app/actions/access";

const StatusSchema = z.enum(Object.keys(ARTICLE_STATUSES) as [ArticleStatus, ...ArticleStatus[]]);
const DateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export async function moveArticle(articleId: string, status: unknown): Promise<ActionResult> {
  const result = await guard(async () => {
    const to = StatusSchema.safeParse(status);
    if (!to.success) throw new AccessError("Choose a stage.");
    const { userId, article, role } = await requireArticle(articleId, "article.move");
    const from = (article.status ?? "draft") as ArticleStatus;
    if (from === to.data) return;
    if (!canMove(role, from, to.data)) throw new AccessError(`Your role can’t move articles from ${ARTICLE_STATUSES[from]} to ${ARTICLE_STATUSES[to.data]}.`);
    article.set({ status: to.data });
    await article.save();
    await recordActivity({ journalId: article.journalId, articleId: article._id, actorId: userId, kind: to.data === "published" ? "publish" : "status", data: { from, to: to.data } });
  });
  if (result.ok) refresh();
  return result;
}

export async function assignArticle(articleId: string, assigneeId: string | null): Promise<ActionResult> {
  const result = await guard(async () => {
    const { userId, article } = await requireArticle(articleId, "article.assign");
    let name = "";
    if (assigneeId !== null) {
      if (!isObjectId(assigneeId)) throw new AccessError("Choose a team member.");
      const journal = await Journal.findById(article.journalId).select("members").lean();
      const role = memberRole(journal?.members, assigneeId);
      if (!role || role === "viewer") throw new AccessError("Only team members who can work on articles can be assigned.");
      name = (await User.findById(assigneeId).select("name").lean())?.name ?? "";
    }
    if (String(article.assigneeId ?? "") === String(assigneeId ?? "")) return;
    article.set({ assigneeId });
    await article.save();
    await recordActivity({ journalId: article.journalId, articleId: article._id, actorId: userId, kind: "assign", data: { to: name } });
  });
  if (result.ok) refresh();
  return result;
}

export async function setDueDate(articleId: string, date: string | null): Promise<ActionResult> {
  const result = await guard(async () => {
    if (date !== null && !DateSchema.safeParse(date).success) throw new AccessError("Use a valid date.");
    const { userId, article } = await requireArticle(articleId, "article.assign");
    const due = date ? new Date(`${date}T23:59:59.000Z`) : null;
    if (due && Number.isNaN(due.valueOf())) throw new AccessError("Use a valid date.");
    article.set({ dueDate: due });
    await article.save();
    await recordActivity({ journalId: article.journalId, articleId: article._id, actorId: userId, kind: "due", data: { to: date ?? "" } });
  });
  if (result.ok) refresh();
  return result;
}

const CommentSchema = z.object({
  body: z.string().trim().min(1, { error: "Write a comment first." }).max(4000, { error: "Keep comments under 4,000 characters." }),
  mentions: z.array(z.string().regex(/^[a-f0-9]{24}$/)).max(20).default([]),
});

export async function addComment(articleId: string, input: unknown): Promise<ActionResult> {
  const result = await guard(async () => {
    const parsed = CommentSchema.safeParse(input);
    if (!parsed.success) throw new AccessError(parsed.error.issues[0]?.message ?? "Check the comment.");
    const { userId, article } = await requireArticle(articleId, "comment.write");
    const journal = await Journal.findById(article.journalId).select("members").lean();
    const mentions = [...new Set(parsed.data.mentions)].filter((id) => memberRole(journal?.members, id));
    await Comment.create({ articleId: article._id, journalId: article.journalId, authorId: userId, body: parsed.data.body, mentions });
    await recordActivity({ journalId: article.journalId, articleId: article._id, actorId: userId, kind: "comment", data: { mentions: String(mentions.length) } });
  });
  if (result.ok) refresh();
  return result;
}

export async function deleteComment(commentId: string): Promise<ActionResult> {
  const result = await guard(async () => {
    if (!isObjectId(commentId)) throw new AccessError("Comment not found.");
    const userId = await requireUserId();
    const comment = await Comment.findById(commentId);
    if (!comment) throw new AccessError("Comment not found.");
    const { role } = await requireArticle(comment.articleId.toString(), "article.view");
    if (comment.authorId.toString() !== userId && role !== "owner") throw new AccessError("You can only delete your own comments.");
    await comment.deleteOne();
  });
  if (result.ok) refresh();
  return result;
}
