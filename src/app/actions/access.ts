import "server-only";
import { connectDb, isObjectId } from "@/lib/db";
import { Article, Journal } from "@/lib/models";
import { readSessionUserId } from "@/lib/session";
import { can, isMemberRole, MEMBER_ROLES, rolesFor, type MemberRole, type Permission } from "@/lib/permissions";

export class AccessError extends Error {}

export type Gate = Permission | MemberRole[];

export async function requireUserId() {
  const userId = await readSessionUserId();
  if (!userId || !isObjectId(userId)) throw new AccessError("Your session has ended. Sign in again.");
  await connectDb();
  return userId;
}

export function memberRole(members: { userId: unknown; role?: unknown }[] | undefined, userId: string): MemberRole | null {
  const role = (members ?? []).find((m) => String(m.userId) === userId)?.role;
  return isMemberRole(role) ? role : null;
}

function denied(role: MemberRole) {
  return new AccessError(`Your role (${MEMBER_ROLES[role]}) can’t do that in this journal.`);
}

export async function requireJournalMember(journalId: string, gate: Gate = ["owner", "editor"]) {
  const userId = await requireUserId();
  if (!isObjectId(journalId)) throw new AccessError("Journal not found.");
  const journal = await Journal.findOne({ _id: journalId, "members.userId": userId });
  if (!journal) throw new AccessError("You don’t have access to this journal.");
  const role = memberRole(journal.members, userId);
  if (!role) throw new AccessError("You don’t have access to this journal.");
  const allowed = Array.isArray(gate) ? gate : rolesFor(gate);
  if (!allowed.includes(role)) throw denied(role);
  return { userId, journal, role };
}

export async function requireArticle(articleId: string, action: Permission = "article.edit") {
  const userId = await requireUserId();
  if (!isObjectId(articleId)) throw new AccessError("Article not found.");
  const article = await Article.findById(articleId);
  if (!article) throw new AccessError("Article not found.");
  const journal = await Journal.findOne({ _id: article.journalId, "members.userId": userId }).select("members").lean();
  const role = memberRole(journal?.members, userId);
  if (!role) throw new AccessError("You don’t have access to this article.");
  if (!can(role, action)) throw denied(role);
  return { userId, article, role };
}

export type ActionResult = { ok: true; savedAt: string } | { ok: false; error: string };

export async function guard(fn: () => Promise<void>): Promise<ActionResult> {
  try {
    await fn();
    return { ok: true, savedAt: new Date().toISOString() };
  } catch (error) {
    if (error instanceof AccessError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "Something went wrong while saving. Try again." };
  }
}
