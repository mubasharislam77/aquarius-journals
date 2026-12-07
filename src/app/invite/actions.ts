"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import * as z from "zod";
import { connectDb, isObjectId } from "@/lib/db";
import { Journal, User } from "@/lib/models";
import { Invite } from "@/lib/models/team";
import { recordActivity } from "@/lib/models/activity";
import { createSession, deleteSession, readSessionUserId } from "@/lib/session";
import { hashToken } from "@/lib/workflow-data";

export type JoinState = { error?: string; fields?: Record<string, string[] | undefined> } | undefined;

const LoginSchema = z.object({
  email: z.email({ error: "Enter a valid email address." }).trim().toLowerCase(),
  password: z.string().min(1, { error: "Enter your password." }),
});

const RegisterSchema = z.object({
  name: z.string().trim().min(2, { error: "Enter your full name." }),
  email: z.email({ error: "Enter a valid email address." }).trim().toLowerCase(),
  password: z
    .string()
    .min(8, { error: "Use at least 8 characters." })
    .regex(/[a-zA-Z]/, { error: "Include a letter." })
    .regex(/[0-9]/, { error: "Include a number." }),
});

async function openInvite(token: string) {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  await connectDb();
  return Invite.findOne({ tokenHash: hashToken(token), acceptedAt: null, revokedAt: null, expiresAt: { $gt: new Date() } }).lean();
}

async function join(token: string, userId: string, email: string): Promise<string> {
  const invite = await openInvite(token);
  if (!invite) return "This invite has expired, was revoked or was already used.";
  if (invite.email !== email.toLowerCase()) return `This invite was sent to ${invite.email}. Sign in with that address.`;
  const claimed = await Invite.findOneAndUpdate({ _id: invite._id, acceptedAt: null, revokedAt: null }, { $set: { acceptedAt: new Date(), acceptedBy: userId } });
  if (!claimed) return "This invite was already used.";
  await Journal.updateOne({ _id: invite.journalId, "members.userId": { $ne: userId } }, { $push: { members: { userId, role: invite.role } } });
  await recordActivity({ journalId: invite.journalId, actorId: userId, kind: "invite.accepted", data: { role: invite.role } });
  return "";
}

export async function acceptInvite(token: string): Promise<JoinState> {
  const userId = await readSessionUserId();
  if (!userId || !isObjectId(userId)) return { error: "Sign in first." };
  await connectDb();
  const user = await User.findById(userId).select("email").lean();
  if (!user) return { error: "Sign in first." };
  const invite = await openInvite(token);
  const error = await join(token, userId, user.email);
  if (error) return { error };
  redirect(`/journals/${invite!.journalId.toString()}`);
}

export async function joinWithLogin(token: string, _: JoinState, form: FormData): Promise<JoinState> {
  const parsed = LoginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors };
  const invite = await openInvite(token);
  if (!invite) return { error: "This invite has expired, was revoked or was already used." };
  if (invite.email !== parsed.data.email) return { error: `This invite was sent to ${invite.email}. Sign in with that address.` };
  const user = await User.findOne({ email: parsed.data.email });
  const ok = user ? await bcrypt.compare(parsed.data.password, user.passwordHash) : false;
  if (!user || !ok) return { error: "That email and password don’t match an account." };
  const error = await join(token, user._id.toString(), user.email);
  if (error) return { error };
  await createSession(user._id.toString());
  redirect(`/journals/${invite.journalId.toString()}`);
}

export async function joinWithRegister(token: string, _: JoinState, form: FormData): Promise<JoinState> {
  const parsed = RegisterSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fields: z.flattenError(parsed.error).fieldErrors };
  const invite = await openInvite(token);
  if (!invite) return { error: "This invite has expired, was revoked or was already used." };
  if (invite.email !== parsed.data.email) return { error: `This invite was sent to ${invite.email}. Register with that address.` };
  if (await User.exists({ email: parsed.data.email })) return { fields: { email: ["An account with this email already exists. Sign in instead."] } };
  const user = await User.create({ name: parsed.data.name, email: parsed.data.email, passwordHash: await bcrypt.hash(parsed.data.password, 12) });
  const error = await join(token, user._id.toString(), user.email);
  await createSession(user._id.toString());
  if (error) return { error };
  redirect(`/journals/${invite.journalId.toString()}`);
}

export async function switchAccount(token: string) {
  await deleteSession();
  redirect(`/invite/${encodeURIComponent(token)}`);
}
