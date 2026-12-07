import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { ARTICLE_STATUSES, ARTICLE_TYPES, BLOCK_ROLES, MEMBER_ROLES, CITATION_STYLES, GALLEY_TEMPLATES, REF_DISPLAY } from "@/lib/types";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true },
);

const memberSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: Object.keys(MEMBER_ROLES), required: true },
  },
  { _id: false },
);

const journalSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    abbreviation: { type: String, default: "" },
    publisher: { type: String, default: "" },
    issnPrint: { type: String, default: "" },
    issnOnline: { type: String, default: "" },
    doiPrefix: { type: String, default: "" },
    citationStyle: { type: String, enum: Object.keys(CITATION_STYLES), default: "apa" },
    license: { type: String, default: "https://creativecommons.org/licenses/by/4.0/" },
    language: { type: String, default: "en" },
    accent: { type: String, default: "#0e7490" },
    homepage: { type: String, default: "" },
    refDisplay: { type: String, enum: Object.keys(REF_DISPLAY), default: "structured" },
    template: { type: String, enum: Object.keys(GALLEY_TEMPLATES), default: "scholarly" },
    crossmark: { type: Boolean, default: false },
    logo: {
      contentType: { type: String, default: "" },
      data: { type: Buffer },
      updatedAt: { type: Date },
    },
    members: { type: [memberSchema], default: [] },
  },
  { timestamps: true },
);
journalSchema.index({ "members.userId": 1 });

const blockSchema = new Schema(
  {
    id: { type: String, required: true },
    role: { type: String, enum: BLOCK_ROLES, required: true },
    level: { type: Number, default: 0 },
    html: { type: String, default: "" },
    text: { type: String, default: "" },
    assetId: { type: String },
    kind: { type: String },
  },
  { _id: false },
);

const equationSchema = new Schema(
  {
    id: { type: String, required: true },
    mathml: { type: String, default: "" },
    latex: { type: String, default: "" },
    display: { type: Boolean, default: false },
  },
  { _id: false },
);

const footnoteSchema = new Schema({ id: { type: String, required: true }, html: { type: String, default: "" } }, { _id: false });

const authorSchema = new Schema(
  {
    id: String,
    given: { type: String, default: "" },
    surname: { type: String, default: "" },
    email: { type: String, default: "" },
    orcid: { type: String, default: "" },
    affiliation: { type: String, default: "" },
    corresponding: { type: Boolean, default: false },
    credit: { type: [String], default: [] },
  },
  { _id: false },
);

const referenceSchema = new Schema(
  {
    id: String,
    raw: { type: String, default: "" },
    authors: { type: [String], default: [] },
    year: { type: String, default: "" },
    title: { type: String, default: "" },
    source: { type: String, default: "" },
    volume: { type: String, default: "" },
    issue: { type: String, default: "" },
    pages: { type: String, default: "" },
    doi: { type: String, default: "" },
    url: { type: String, default: "" },
  },
  { _id: false },
);

const text = { type: String, default: "" };

const articleSchema = new Schema(
  {
    journalId: { type: Schema.Types.ObjectId, ref: "Journal", required: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: Object.keys(ARTICLE_STATUSES), default: "draft" },
    assigneeId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    dueDate: { type: Date, default: null },
    title: text,
    subtitle: text,
    abstract: text,
    keywords: { type: [String], default: [] },
    translation: {
      language: text,
      title: text,
      abstract: text,
      keywords: { type: [String], default: [] },
    },
    articleType: { type: String, enum: Object.keys(ARTICLE_TYPES), default: "research-article" },
    language: { type: String, default: "en" },
    doi: text,
    volume: text,
    issue: text,
    fpage: text,
    lpage: text,
    elocationId: text,
    received: text,
    accepted: text,
    published: text,
    license: text,
    authors: { type: [authorSchema], default: [] },
    declarations: {
      contributions: text,
      conflicts: text,
      funding: text,
      dataAvailability: text,
      ethics: text,
      consent: text,
      aiDisclosure: text,
      acknowledgements: text,
    },
    blocks: { type: [blockSchema], default: [] },
    body: { type: [blockSchema], default: [] },
    references: { type: [referenceSchema], default: [] },
    equations: { type: [equationSchema], default: [] },
    footnotes: { type: [footnoteSchema], default: [] },
    importWarnings: { type: [String], default: [] },
    xmlSource: {
      enabled: { type: Boolean, default: false },
      xml: { type: String, default: "" },
      editedAt: { type: Date, default: null },
    },
    sourceName: text,
    importedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

const assetSchema = new Schema(
  {
    articleId: { type: Schema.Types.ObjectId, ref: "Article", required: true, index: true },
    contentType: { type: String, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true },
);

const supplementSchema = new Schema(
  {
    articleId: { type: Schema.Types.ObjectId, ref: "Article", required: true, index: true },
    fileId: { type: Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    label: { type: String, default: "" },
    caption: { type: String, default: "" },
    contentType: { type: String, default: "application/octet-stream" },
    size: { type: Number, default: 0 },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

const issueSchema = new Schema(
  {
    journalId: { type: Schema.Types.ObjectId, ref: "Journal", required: true, index: true },
    title: { type: String, default: "" },
    volume: { type: String, default: "" },
    issue: { type: String, default: "" },
    year: { type: String, default: "" },
    published: { type: String, default: "" },
    startPage: { type: Number, default: 1 },
    numbering: { type: String, enum: ["pages", "elocation"], default: "pages" },
    elocationPrefix: { type: String, default: "e" },
    status: { type: String, enum: ["planning", "published"], default: "planning" },
    articles: {
      type: [new Schema({ articleId: { type: Schema.Types.ObjectId, ref: "Article", required: true }, pages: { type: Number, default: 1 } }, { _id: false })],
      default: [],
    },
  },
  { timestamps: true },
);

export function model<T extends Schema>(name: string, schema: T) {
  if (mongoose.models[name] && process.env.NODE_ENV !== "production") mongoose.deleteModel(name);
  return (mongoose.models[name] as Model<InferSchemaType<T>>) ?? mongoose.model(name, schema);
}

export const User = model("User", userSchema);
export const Journal = model("Journal", journalSchema);
export const Article = model("Article", articleSchema);
export const Asset = model("Asset", assetSchema);
export const Supplement = model("Supplement", supplementSchema);
export const Issue = model("Issue", issueSchema);
