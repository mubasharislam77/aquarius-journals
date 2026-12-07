import "server-only";
import { createHash } from "node:crypto";
import { notFound } from "next/navigation";
import { connectDb, isObjectId } from "@/lib/db";
import { Article, Journal, User } from "@/lib/models";
import { Invite } from "@/lib/models/team";
import { Activity } from "@/lib/models/activity";
import { Comment } from "@/lib/models/comment";
import { getArticle, getJournal, journalArticles } from "@/lib/dal";
import { can, isMemberRole } from "@/lib/permissions";
import type { ActivityDTO, CommentDTO, InviteDTO, MemberDTO, MemberRole } from "@/lib/types";

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function usersById(ids: unknown[]) {
  const users = await User.find({ _id: { $in: ids } }).select("name email").lean();
  return new Map(users.map((u) => [u._id.toString(), { name: u.name, email: u.email }]));
}

export async function membersOf(journalId: string): Promise<MemberDTO[]> {
  const journal = await Journal.findById(journalId).select("members").lean();
  const members = journal?.members ?? [];
  const users = await usersById(members.map((m) => m.userId));
  const order: MemberRole[] = ["owner", "editor", "copyeditor", "layout", "viewer"];
  return members
    .filter((m) => isMemberRole(m.role) && users.has(m.userId.toString()))
    .map((m) => ({ id: m.userId.toString(), role: m.role as MemberRole, ...users.get(m.userId.toString())! }))
    .sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role) || a.name.localeCompare(b.name));
}

export async function getTeam(journalId: string) {
  const { user, journal } = await getJournal(journalId);
  const members = await membersOf(journal.id);
  let invites: InviteDTO[] = [];
  if (can(journal.role, "team.manage")) {
    const rows = await Invite.find({ journalId: journal.id, acceptedAt: null, revokedAt: null, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }).lean();
    const inviters = await usersById(rows.map((r) => r.invitedBy));
    invites = rows.map((r) => ({
      id: r._id.toString(),
      email: r.email,
      role: r.role as MemberRole,
      createdAt: (r.createdAt as Date).toISOString(),
      expiresAt: r.expiresAt.toISOString(),
      invitedBy: inviters.get(r.invitedBy.toString())?.name ?? "",
    }));
  }
  return { user, journal, members, invites };
}

export async function getBoard(journalId: string) {
  const { journal, articles } = await journalArticles(journalId);
  const { user } = await getJournal(journalId);
  return { user, journal, articles, members: await membersOf(journal.id) };
}

export async function getInvite(token: string) {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  await connectDb();
  const invite = await Invite.findOne({ tokenHash: hashToken(token) }).lean();
  if (!invite) return null;
  const journal = await Journal.findById(invite.journalId).select("name accent abbreviation").lean();
  if (!journal) return null;
  const inviter = await User.findById(invite.invitedBy).select("name").lean();
  const state = invite.revokedAt ? "revoked" : invite.acceptedAt ? "used" : invite.expiresAt < new Date() ? "expired" : "open";
  return {
    state: state as "open" | "revoked" | "used" | "expired",
    email: invite.email,
    role: invite.role as MemberRole,
    journalId: journal._id.toString(),
    journalName: journal.name,
    accent: journal.accent,
    inviter: inviter?.name ?? "A colleague",
    expiresAt: invite.expiresAt.toISOString(),
  };
}

export async function articleThread(articleId: string) {
  const { user, article, journal } = await getArticle(articleId);
  const [comments, activity, members] = await Promise.all([
    Comment.find({ articleId: article.id }).sort({ createdAt: 1 }).limit(300).lean(),
    Activity.find({ articleId: article.id }).sort({ createdAt: -1 }).limit(100).lean(),
    membersOf(journal.id),
  ]);
  const names = await usersById([...comments.map((c) => c.authorId), ...activity.map((a) => a.actorId)]);
  const commentDTOs: CommentDTO[] = comments.map((c) => ({
    id: c._id.toString(),
    authorId: c.authorId.toString(),
    author: names.get(c.authorId.toString())?.name ?? "Former member",
    body: c.body,
    mentions: c.mentions.map(String),
    createdAt: (c.createdAt as Date).toISOString(),
  }));
  return { user, journal, article, members, comments: commentDTOs, activity: activity.map((a) => toActivity(a, names, article.title)) };
}

export async function journalActivity(journalId: string, limit = 30) {
  if (!isObjectId(journalId)) notFound();
  const rows = await Activity.find({ journalId }).sort({ createdAt: -1 }).limit(limit).lean();
  const names = await usersById(rows.map((r) => r.actorId));
  const titles = new Map((await Article.find({ _id: { $in: rows.map((r) => r.articleId).filter(Boolean) } }).select("title").lean()).map((a) => [a._id.toString(), a.title]));
  return rows.map((r) => toActivity(r, names, titles.get(String(r.articleId)) ?? ""));
}

type ActivityRow = { _id: unknown; kind: string; actorId: unknown; articleId?: unknown; data?: unknown; createdAt?: unknown };

function toActivity(r: ActivityRow, names: Map<string, { name: string }>, title: string): ActivityDTO {
  const data = Object.fromEntries(Object.entries((r.data ?? {}) as Record<string, unknown>).map(([k, v]) => [k, String(v ?? "")]));
  return {
    id: String(r._id),
    kind: r.kind,
    actor: names.get(String(r.actorId))?.name ?? "Someone",
    articleId: r.articleId ? String(r.articleId) : null,
    articleTitle: title || "Untitled article",
    data,
    createdAt: new Date(r.createdAt as Date).toISOString(),
  };
}
