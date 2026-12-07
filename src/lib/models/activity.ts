import "server-only";
import { Schema } from "mongoose";
import { model } from "@/lib/models";

export const ACTIVITY_KINDS = [
  "article.created",
  "status",
  "assign",
  "due",
  "invite.created",
  "invite.accepted",
  "member.role",
  "member.removed",
  "import",
  "export",
  "publish",
  "comment",
] as const;

const activitySchema = new Schema(
  {
    journalId: { type: Schema.Types.ObjectId, ref: "Journal", required: true, index: true },
    articleId: { type: Schema.Types.ObjectId, ref: "Article", default: null, index: true },
    actorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    kind: { type: String, enum: ACTIVITY_KINDS, required: true },
    data: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
activitySchema.index({ journalId: 1, createdAt: -1 });

export const Activity = model("Activity", activitySchema);

export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

type Id = { toString(): string } | string;

export async function recordActivity(entry: { journalId: Id; articleId?: Id | null; actorId: Id; kind: ActivityKind; data?: Record<string, unknown> }) {
  try {
    await Activity.create({ journalId: String(entry.journalId), articleId: entry.articleId ? String(entry.articleId) : null, actorId: String(entry.actorId), kind: entry.kind, data: entry.data ?? {} });
  } catch (error) {
    console.error(error);
  }
}
