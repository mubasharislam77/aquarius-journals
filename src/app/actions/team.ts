"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import * as z from "zod";
import { isObjectId } from "@/lib/db";
import { Journal, User } from "@/lib/models";
import { Invite } from "@/lib/models/team";
import { recordActivity } from "@/lib/models/activity";
import { hashToken } from "@/lib/workflow-data";
import { MEMBER_ROLES, type MemberRole } from "@/lib/types";
import { AccessError, guard, memberRole, requireJournalMember, requireUserId, type ActionResult } from "@/app/actions/access";

const INVITE_DAYS = 7;
const RoleSchema = z.enum(Object.keys(MEMBER_ROLES) as [MemberRole, ...MemberRole[]]);
const InviteSchema = z.object({
  email: z.email({ error: "Enter a valid email address." }).trim().toLowerCase(),
  role: RoleSchema,
});

export type InviteResult = { ok: true; token: string; email: string } | { ok: false; error: string };

function newToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + INVITE_DAYS * 864e5) };
}

export async function createInvite(journalId: string, input: unknown): Promise<InviteResult> {
  let out: InviteResult = { ok: false, error: "Something went wrong." };
  const result = await guard(async () => {
    const parsed = InviteSchema.safeParse(input);
    if (!parsed.success) throw new AccessError(parsed.error.issues[0]?.message ?? "Check the invite.");
    const { userId, journal } = await requireJournalMember(journalId, "team.manage");
    const existing = await User.findOne({ email: parsed.data.email }).select("_id").lean();
    if (existing && memberRole(journal.members, existing._id.toString())) throw new AccessError("That person is already on the team.");
    const open = await Invite.countDocuments({ journalId: journal._id, acceptedAt: null, revokedAt: null, expiresAt: { $gt: new Date() } });
    if (open >= 100) throw new AccessError("Revoke some pending invites first.");
    await Invite.updateMany({ journalId: journal._id, email: parsed.data.email, acceptedAt: null, revokedAt: null }, { $set: { revokedAt: new Date() } });
    const t = newToken();
    await Invite.create({ journalId: journal._id, email: parsed.data.email, role: parsed.data.role, invitedBy: userId, tokenHash: t.tokenHash, expiresAt: t.expiresAt });
    await recordActivity({ journalId: journal._id, actorId: userId, kind: "invite.created", data: { email: parsed.data.email, role: parsed.data.role } });
    out = { ok: true, token: t.token, email: parsed.data.email };
  });
  if (!result.ok) return result;
  refresh();
  return out;
}

async function ownInvite(inviteId: string) {
  if (!isObjectId(inviteId)) throw new AccessError("Invite not found.");
  const invite = await Invite.findById(inviteId);
  if (!invite) throw new AccessError("Invite not found.");
  await requireJournalMember(invite.journalId.toString(), "team.manage");
  return invite;
}

export async function renewInvite(inviteId: string): Promise<InviteResult> {
  let out: InviteResult = { ok: false, error: "Something went wrong." };
  const result = await guard(async () => {
    const invite = await ownInvite(inviteId);
    if (invite.acceptedAt || invite.revokedAt) throw new AccessError("This invite can’t be renewed.");
    const t = newToken();
    invite.set({ tokenHash: t.tokenHash, expiresAt: t.expiresAt });
    await invite.save();
    out = { ok: true, token: t.token, email: invite.email };
  });
  if (!result.ok) return result;
  refresh();
  return out;
}

export async function revokeInvite(inviteId: string): Promise<ActionResult> {
  const result = await guard(async () => {
    const invite = await ownInvite(inviteId);
    invite.set({ revokedAt: new Date() });
    await invite.save();
  });
  if (result.ok) refresh();
  return result;
}

function ownerCount(members: { role?: unknown }[]) {
  return members.filter((m) => m.role === "owner").length;
}

export async function changeMemberRole(journalId: string, memberId: string, role: unknown): Promise<ActionResult> {
  const result = await guard(async () => {
    const next = RoleSchema.safeParse(role);
    if (!next.success || !isObjectId(memberId)) throw new AccessError("Choose a role.");
    const { userId, journal } = await requireJournalMember(journalId, "team.manage");
    const current = memberRole(journal.members, memberId);
    if (!current) throw new AccessError("That person isn’t on the team.");
    if (current === "owner" && next.data !== "owner" && ownerCount(journal.members) < 2) throw new AccessError("A journal needs at least one managing editor. Promote someone else first.");
    await Journal.updateOne({ _id: journal._id, "members.userId": memberId }, { $set: { "members.$.role": next.data } });
    await recordActivity({ journalId: journal._id, actorId: userId, kind: "member.role", data: { memberId, from: current, to: next.data } });
  });
  if (result.ok) refresh();
  return result;
}

export async function removeMember(journalId: string, memberId: string): Promise<ActionResult> {
  const result = await guard(async () => {
    if (!isObjectId(memberId)) throw new AccessError("That person isn’t on the team.");
    const self = (await requireUserId()) === memberId;
    const { userId, journal } = await requireJournalMember(journalId, self ? "journal.view" : "team.manage");
    const current = memberRole(journal.members, memberId);
    if (!current) throw new AccessError("That person isn’t on the team.");
    if (current === "owner" && ownerCount(journal.members) < 2) throw new AccessError("The last managing editor can’t be removed.");
    const removed = await User.findById(memberId).select("name").lean();
    await Journal.updateOne({ _id: journal._id }, { $pull: { members: { userId: memberId } } });
    await recordActivity({ journalId: journal._id, actorId: userId, kind: "member.removed", data: { name: removed?.name ?? "", self: String(self) } });
  });
  if (result.ok) refresh();
  return result;
}
