import "server-only";
import type { Types } from "mongoose";
import { Asset, Journal, Supplement } from "@/lib/models";
import { toArticleDTO, toJournalDTO, toSupplementDTO } from "@/lib/dto";
import type { ArticleDTO, JournalDTO, SupplementDTO } from "@/lib/types";
import { AccessError } from "@/app/actions/access";

type ArticleDoc = { _id: Types.ObjectId; journalId: Types.ObjectId; toObject(): unknown };

export type ExportBundle = {
  article: ArticleDTO;
  journal: JournalDTO;
  supplements: (SupplementDTO & { fileId: string })[];
  assets: Map<string, { contentType: string; data: Buffer }>;
  assetTypes: Map<string, string>;
  logo: { contentType: string; data: Buffer } | null;
};

export async function loadExport(doc: ArticleDoc, userId: string, withData = false): Promise<ExportBundle> {
  const journalDoc = await Journal.findById(doc.journalId).select(withData ? "" : "-logo.data").lean();
  if (!journalDoc) throw new AccessError("Journal not found.");
  const article = toArticleDTO(doc.toObject() as never);
  const journal = toJournalDTO(journalDoc as never, userId);
  const ids = article.body.map((b) => b.assetId).filter(Boolean);
  const assetDocs = await Asset.find({ _id: { $in: ids }, articleId: doc._id }).select(withData ? "" : "-data").lean();
  const assets = new Map<string, { contentType: string; data: Buffer }>();
  const assetTypes = new Map<string, string>();
  for (const a of assetDocs) {
    assetTypes.set(a._id.toString(), a.contentType);
    if (withData) assets.set(a._id.toString(), { contentType: a.contentType, data: Buffer.from(a.data.buffer, a.data.byteOffset, a.data.byteLength) });
  }
  const sups = await Supplement.find({ articleId: doc._id }).sort({ order: 1, createdAt: 1 }).lean();
  const logoDoc = (journalDoc as { logo?: { contentType?: string; data?: { buffer: ArrayBuffer; byteOffset: number; byteLength: number } } }).logo;
  return {
    article,
    journal,
    supplements: sups.map((s) => ({ ...toSupplementDTO(s as never), fileId: s.fileId.toString() })),
    assets,
    assetTypes,
    logo: withData && logoDoc?.data && logoDoc.contentType ? { contentType: logoDoc.contentType, data: Buffer.from(logoDoc.data.buffer, logoDoc.data.byteOffset, logoDoc.data.byteLength) } : null,
  };
}

export const dataUri = (contentType: string, data: Buffer) => `data:${contentType};base64,${data.toString("base64")}`;
