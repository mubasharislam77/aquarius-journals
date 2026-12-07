import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

export const OJS_VERSIONS = ["3.3", "3.4", "3.5"] as const;
export type OjsVersion = (typeof OJS_VERSIONS)[number];

const integrationSchema = new Schema(
  {
    journalId: { type: Schema.Types.ObjectId, ref: "Journal", required: true, unique: true },
    ojs: {
      baseUrl: { type: String, default: "" },
      journalPath: { type: String, default: "" },
      version: { type: String, enum: OJS_VERSIONS, default: "3.4" },
      apiToken: { type: String, default: "" },
      locale: { type: String, default: "" },
      sectionRef: { type: String, default: "ART" },
      sectionId: { type: Number, default: null },
      authorGroupRef: { type: String, default: "Author" },
      authorGroupId: { type: Number, default: null },
      genre: { type: String, default: "Article Text" },
      genreId: { type: Number, default: null },
      uploader: { type: String, default: "" },
      landingTemplate: { type: String, default: "" },
    },
    crossref: {
      username: { type: String, default: "" },
      role: { type: String, default: "" },
      password: { type: String, default: "" },
      depositorName: { type: String, default: "" },
      registrant: { type: String, default: "" },
      email: { type: String, default: "" },
      testMode: { type: Boolean, default: true },
    },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

export type IntegrationDoc = InferSchemaType<typeof integrationSchema>;

export const Integration = (mongoose.models.Integration as Model<IntegrationDoc>) ?? mongoose.model("Integration", integrationSchema);
