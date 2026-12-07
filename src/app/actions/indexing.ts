"use server";

import * as z from "zod";
import { JournalProfileModel } from "@/lib/models/profile";
import { ACCESS_MODELS, FREQUENCIES, HJRS_CATEGORIES, PEER_REVIEW_TYPES, PUBLISHER_TYPES } from "@/lib/indexing/types";
import { AccessError, guard, requireJournalMember, type ActionResult } from "@/app/actions/access";

const line = (max = 300) => z.string().trim().max(max).default("");
const url = z.string().trim().max(500).refine((v) => !v || /^https?:\/\/\S+$/.test(v), { error: "Use a full address starting with https://" }).default("");
const pick = <T extends Record<string, unknown>>(obj: T) => z.enum([...(Object.keys(obj) as [string, ...string[]]), ""]).default("");

const Member = z.object({
  id: z.string().max(40),
  name: line(160),
  role: line(80),
  affiliation: line(300),
  country: line(80),
  orcid: z.string().trim().max(60).transform((v) => v.replace(/^https?:\/\/orcid\.org\//, "")).default(""),
  email: line(160),
});

const Profile = z.object({
  launchYear: z.string().trim().regex(/^((19|20)\d{2})?$/, { error: "Use a four-digit year." }).default(""),
  frequency: pick(FREQUENCIES),
  country: line(80),
  institution: line(200),
  institutionAliases: line(400),
  publisherType: pick(PUBLISHER_TYPES),
  subjects: line(400),
  contactEmail: z.string().trim().max(160).refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), { error: "That email doesn’t look right." }).default(""),
  contactAddress: line(400),
  aimsScopeUrl: url,
  boardUrl: url,
  authorGuidelinesUrl: url,
  peerReviewType: pick(PEER_REVIEW_TYPES),
  peerReviewUrl: url,
  foreignReviewers: z.boolean().default(false),
  reviewersPerArticle: z.string().trim().regex(/^(\d)?$/, { error: "Enter the number of reviewers." }).default(""),
  submissionSystem: line(60),
  reviewWeeks: z.string().trim().regex(/^(\d{1,2})?$/).default(""),
  accessModel: pick(ACCESS_MODELS),
  openAccessUrl: url,
  authorsRetainCopyright: z.boolean().default(false),
  copyrightUrl: url,
  apcCharged: z.boolean().default(false),
  apcAmount: line(80),
  apcUrl: url,
  waiverPolicy: z.boolean().default(false),
  plagiarismTool: line(80),
  similarityLimit: z.string().trim().regex(/^(\d{1,2})?$/, { error: "Enter a percentage." }).default(""),
  plagiarismUrl: url,
  ethicsUrl: url,
  copeMember: z.boolean().default(false),
  correctionsUrl: url,
  archiving: z.array(z.string().max(60)).max(12).default([]),
  archivingUrl: url,
  hjrsCategory: z.enum(HJRS_CATEGORIES).default(""),
  indexes: z.array(z.string().max(60)).max(20).default([]),
  board: z.array(Member).max(120).default([]),
});

export async function saveProfile(journalId: string, input: unknown): Promise<ActionResult> {
  return guard(async () => {
    const parsed = Profile.safeParse(input);
    if (!parsed.success) throw new AccessError(parsed.error.issues[0]?.message ?? "Some fields need attention.");
    const { journal } = await requireJournalMember(journalId);
    await JournalProfileModel.updateOne({ journalId: journal._id }, { $set: { ...parsed.data, board: parsed.data.board.filter((m) => m.name || m.affiliation) } }, { upsert: true });
  });
}
