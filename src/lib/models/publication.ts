import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

export const PUBLICATION_STATUSES = ["packaged", "sent", "partial", "failed"] as const;
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];

const stepSchema = new Schema({ label: String, ok: Boolean, detail: { type: String, default: "" } }, { _id: false });

const publicationSchema = new Schema(
  {
    journalId: { type: Schema.Types.ObjectId, ref: "Journal", required: true, index: true },
    scope: { type: String, enum: ["article", "issue"], required: true },
    targetId: { type: Schema.Types.ObjectId, required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    method: { type: String, enum: ["package", "api"], required: true },
    ojsVersion: { type: String, default: "" },
    status: { type: String, enum: PUBLICATION_STATUSES, required: true },
    submissionId: { type: Number, default: null },
    publicationId: { type: Number, default: null },
    url: { type: String, default: "" },
    message: { type: String, default: "" },
    steps: { type: [stepSchema], default: [] },
  },
  { timestamps: true },
);

export type PublicationDoc = InferSchemaType<typeof publicationSchema>;

export const OjsPublication = (mongoose.models.OjsPublication as Model<PublicationDoc>) ?? mongoose.model("OjsPublication", publicationSchema);
