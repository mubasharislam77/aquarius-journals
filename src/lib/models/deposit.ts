import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

export const DEPOSIT_STATUSES = ["submitted", "queued", "completed", "warning", "failed", "error"] as const;
export type DepositStatus = (typeof DEPOSIT_STATUSES)[number];

const depositSchema = new Schema(
  {
    journalId: { type: Schema.Types.ObjectId, ref: "Journal", required: true, index: true },
    scope: { type: String, enum: ["article", "issue"], required: true },
    targetId: { type: Schema.Types.ObjectId, required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    batchId: { type: String, required: true },
    test: { type: Boolean, default: true },
    status: { type: String, enum: DEPOSIT_STATUSES, default: "submitted" },
    dois: { type: [String], default: [] },
    resourceUrls: { type: [String], default: [] },
    message: { type: String, default: "" },
    httpStatus: { type: Number, default: 0 },
    counts: {
      records: { type: Number, default: 0 },
      success: { type: Number, default: 0 },
      warning: { type: Number, default: 0 },
      failure: { type: Number, default: 0 },
    },
    diagnostics: {
      type: [new Schema({ doi: String, status: String, message: String }, { _id: false })],
      default: [],
    },
    log: { type: String, default: "" },
    checkedAt: { type: Date, default: null },
    checks: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export type DepositDoc = InferSchemaType<typeof depositSchema>;

export const Deposit = (mongoose.models.Deposit as Model<DepositDoc>) ?? mongoose.model("Deposit", depositSchema);
