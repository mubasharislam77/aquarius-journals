import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const text = { type: String, default: "" };

const boardMemberSchema = new Schema(
  {
    id: text,
    name: text,
    role: text,
    affiliation: text,
    country: text,
    orcid: text,
    email: text,
  },
  { _id: false },
);

const profileSchema = new Schema(
  {
    journalId: { type: Schema.Types.ObjectId, ref: "Journal", required: true, unique: true },
    launchYear: text,
    frequency: text,
    country: { type: String, default: "Pakistan" },
    institution: text,
    institutionAliases: text,
    publisherType: text,
    subjects: text,
    contactEmail: text,
    contactAddress: text,
    aimsScopeUrl: text,
    boardUrl: text,
    authorGuidelinesUrl: text,
    peerReviewType: text,
    peerReviewUrl: text,
    foreignReviewers: { type: Boolean, default: false },
    reviewersPerArticle: text,
    submissionSystem: text,
    reviewWeeks: text,
    accessModel: text,
    openAccessUrl: text,
    authorsRetainCopyright: { type: Boolean, default: false },
    copyrightUrl: text,
    apcCharged: { type: Boolean, default: false },
    apcAmount: text,
    apcUrl: text,
    waiverPolicy: { type: Boolean, default: false },
    plagiarismTool: text,
    similarityLimit: text,
    plagiarismUrl: text,
    ethicsUrl: text,
    copeMember: { type: Boolean, default: false },
    correctionsUrl: text,
    archiving: { type: [String], default: [] },
    archivingUrl: text,
    hjrsCategory: text,
    indexes: { type: [String], default: [] },
    board: { type: [boardMemberSchema], default: [] },
  },
  { timestamps: true },
);

export const JournalProfileModel =
  (mongoose.models.JournalProfile as Model<InferSchemaType<typeof profileSchema>>) ?? mongoose.model("JournalProfile", profileSchema);
