import * as z from "zod";
import { ARTICLE_STATUSES, ARTICLE_TYPES, BLOCK_ROLES, BODY_ROLES, CREDIT_ROLES } from "@/lib/types";
import { sanitizeBlock, sanitizeInline, htmlToText } from "@/lib/import/html";

const short = (max = 500) => z.string().trim().max(max).default("");
const date = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, { error: "Use a full date." }).default("");

const blockFields = {
  id: z.string().min(1).max(60),
  level: z.number().int().min(0).max(6).default(0),
  html: z.string().max(400_000),
  assetId: z.string().regex(/^[a-f0-9]{24}$/).optional(),
  kind: z.string().max(40).optional(),
};

function cleanBlock<T extends { role: string; html: string }>(b: T) {
  const html = ["list", "table"].includes(b.role) ? sanitizeBlock(b.html) : b.role === "equation" ? (b.html.match(/⟦m:[A-Za-z0-9_-]{1,40}⟧/)?.[0] ?? "") : sanitizeInline(b.html);
  return { ...b, html, text: htmlToText(html) };
}

export const BlocksSchema = z.array(z.object({ ...blockFields, role: z.enum(BLOCK_ROLES) }).transform(cleanBlock)).max(5000);
export const BodySchema = z.array(z.object({ ...blockFields, role: z.enum(BODY_ROLES) }).transform(cleanBlock)).max(5000);

export const DetailsSchema = z.object({
  title: short(1000),
  subtitle: short(1000),
  abstract: z.string().trim().max(20000).default(""),
  keywords: z.array(z.string().trim().min(1).max(120)).max(30).default([]),
  articleType: z.enum(Object.keys(ARTICLE_TYPES) as [keyof typeof ARTICLE_TYPES]),
  status: z.enum(Object.keys(ARTICLE_STATUSES) as [keyof typeof ARTICLE_STATUSES]),
  language: z.string().trim().min(2).max(10),
  doi: short(200),
  volume: short(20),
  issue: short(20),
  fpage: short(20),
  lpage: short(20),
  elocationId: short(40),
  received: date,
  accepted: date,
  published: date,
  license: short(300),
});

export const TranslationSchema = z.object({
  language: z.string().trim().max(10).regex(/^([a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*)?$/, { error: "Use a language code such as en or ur." }).default(""),
  title: short(1000),
  abstract: z.string().trim().max(20000).default(""),
  keywords: z.array(z.string().trim().min(1).max(120)).max(30).default([]),
});

export const AuthorsSchema = z
  .array(
    z.object({
      id: z.string().min(1).max(60),
      given: short(120),
      surname: short(120),
      email: short(200),
      orcid: z.string().trim().max(60).transform((v) => v.replace(/^https?:\/\/orcid\.org\//, "")),
      affiliation: short(600),
      corresponding: z.boolean().default(false),
      credit: z.array(z.enum(CREDIT_ROLES)).default([]),
    }),
  )
  .max(200);

export const ReferencesSchema = z
  .array(
    z.object({
      id: z.string().min(1).max(60),
      raw: short(4000),
      authors: z.array(z.string().trim().min(1).max(200)).max(100).default([]),
      year: short(12),
      title: short(1500),
      source: short(600),
      volume: short(30),
      issue: short(30),
      pages: short(40),
      doi: z.string().trim().max(300).transform((v) => v.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")),
      url: short(1000),
    }),
  )
  .max(1500);

export const DeclarationsSchema = z.object({
  contributions: short(6000),
  conflicts: short(6000),
  funding: short(6000),
  dataAvailability: short(6000),
  ethics: short(6000),
  consent: short(6000),
  aiDisclosure: short(6000),
  acknowledgements: short(6000),
});

const tokenId = z.string().regex(/^[A-Za-z0-9_-]{1,40}$/);

export const EquationsSchema = z
  .array(z.object({ id: tokenId, latex: z.string().max(20000).default(""), display: z.boolean().default(false) }))
  .max(2000);

export const FootnotesSchema = z
  .array(z.object({ id: tokenId, html: z.string().max(20000).transform((v) => sanitizeInline(v)) }))
  .max(2000);
