import "server-only";
import { JournalProfileModel } from "@/lib/models/profile";
import { EMPTY_PROFILE, FREQUENCIES, HJRS_CATEGORIES, PUBLISHER_TYPES, type BoardMember, type JournalProfile } from "@/lib/indexing/types";

const str = (v: unknown) => (typeof v === "string" ? v : "");
const bool = (v: unknown) => v === true;
const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

export function toProfile(doc: Record<string, unknown> | null): JournalProfile {
  if (!doc) return EMPTY_PROFILE;
  const out = { ...EMPTY_PROFILE } as Record<string, unknown>;
  for (const [key, fallback] of Object.entries(EMPTY_PROFILE)) {
    const v = doc[key];
    if (typeof fallback === "string") out[key] = str(v) || fallback;
    else if (typeof fallback === "boolean") out[key] = bool(v);
    else if (key !== "board") out[key] = list(v);
  }
  const board = Array.isArray(doc.board) ? (doc.board as Record<string, unknown>[]) : [];
  out.board = board.map(
    (m, i): BoardMember => ({ id: str(m.id) || `m${i}`, name: str(m.name), role: str(m.role), affiliation: str(m.affiliation), country: str(m.country), orcid: str(m.orcid), email: str(m.email) }),
  );
  out.frequency = Object.hasOwn(FREQUENCIES, str(doc.frequency)) ? str(doc.frequency) : "";
  out.publisherType = Object.hasOwn(PUBLISHER_TYPES, str(doc.publisherType)) ? str(doc.publisherType) : "";
  out.hjrsCategory = (HJRS_CATEGORIES as readonly string[]).includes(str(doc.hjrsCategory)) ? str(doc.hjrsCategory) : "";
  out.updatedAt = doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : "";
  return out as JournalProfile;
}

export async function loadProfile(journalId: string): Promise<JournalProfile> {
  const doc = await JournalProfileModel.findOne({ journalId }).lean();
  return toProfile(doc as Record<string, unknown> | null);
}

export async function loadProfiles(journalIds: string[]): Promise<Map<string, JournalProfile>> {
  const docs = await JournalProfileModel.find({ journalId: { $in: journalIds } }).lean();
  return new Map(docs.map((d) => [d.journalId.toString(), toProfile(d as Record<string, unknown>)]));
}
