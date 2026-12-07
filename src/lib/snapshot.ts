import * as z from "zod";
import { AuthorsSchema, DeclarationsSchema, DetailsSchema } from "@/lib/schemas";
import { ARTICLE_TYPES, DECLARATION_KINDS, DECLARATION_LABELS, type ArticleDTO, type Author, type Declarations } from "@/lib/types";

export const SNAPSHOT_FORMAT = "aquarius.article-details";

export const SNAPSHOT_FIELDS = {
  title: "Title",
  subtitle: "Subtitle",
  abstract: "Abstract",
  keywords: "Keywords",
  articleType: "Article type",
  language: "Language",
  doi: "DOI",
  volume: "Volume",
  issue: "Issue",
  fpage: "First page",
  lpage: "Last page",
  elocationId: "Article number",
  received: "Received",
  accepted: "Accepted",
  published: "Published",
} as const;
export type SnapshotField = keyof typeof SNAPSHOT_FIELDS;

const details = DetailsSchema.pick(Object.fromEntries(Object.keys(SNAPSHOT_FIELDS).map((k) => [k, true])) as Record<SnapshotField, true>);

export const SnapshotSchema = z.object({
  format: z.literal(SNAPSHOT_FORMAT, { error: "This isn’t an Aquarius article details file." }),
  version: z.literal(1, { error: "This details file was made by a newer version of Aquarius." }),
  exportedAt: z.string().max(40).optional(),
  details: details.partial(),
  authors: AuthorsSchema.optional(),
  declarations: DeclarationsSchema.partial().optional(),
});

export type SnapshotDetails = Pick<ArticleDTO, SnapshotField>;
export type Snapshot = { details: Partial<SnapshotDetails>; authors?: Author[]; declarations?: Partial<Declarations> };
export type Current = { details: SnapshotDetails; authors: Author[]; declarations: Declarations };

export function buildSnapshot(current: Current) {
  return {
    format: SNAPSHOT_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    details: current.details,
    authors: current.authors,
    declarations: current.declarations,
  };
}

const own = (o: unknown, key: string) => !!o && typeof o === "object" && Object.prototype.hasOwnProperty.call(o, key);

export function parseSnapshot(raw: unknown): { ok: true; snapshot: Snapshot } | { ok: false; error: string } {
  const result = SnapshotSchema.safeParse(raw);
  if (!result.success) {
    const issue = result.error.issues[0];
    return { ok: false, error: `${issue?.path.length ? `${issue.path.join(".")}: ` : ""}${issue?.message ?? "Invalid file"}` };
  }
  const input = raw as { details?: unknown; authors?: unknown; declarations?: unknown };
  const pick = <T extends object>(parsed: T | undefined, source: unknown) =>
    Object.fromEntries(Object.entries(parsed ?? {}).filter(([k]) => own(source, k))) as Partial<T>;
  return {
    ok: true,
    snapshot: {
      details: pick(result.data.details, input.details) as Partial<SnapshotDetails>,
      authors: own(input, "authors") ? result.data.authors : undefined,
      declarations: own(input, "declarations") ? (pick(result.data.declarations, input.declarations) as Partial<Declarations>) : undefined,
    },
  };
}

export type DiffRow = { key: string; label: string; before: string; after: string };

const show = (key: string, v: unknown) => {
  if (Array.isArray(v)) return v.join("; ");
  if (key === "articleType") return ARTICLE_TYPES[v as keyof typeof ARTICLE_TYPES] ?? String(v ?? "");
  return String(v ?? "");
};
const authorLine = (a: Author) =>
  [[a.given, a.surname].filter(Boolean).join(" "), a.corresponding && "(corresponding)", a.email, a.orcid && `ORCID ${a.orcid}`, a.affiliation, a.credit.length && a.credit.join(", ")]
    .filter(Boolean)
    .join(" · ");

export function diffSnapshot(current: Current, next: Snapshot): DiffRow[] {
  const rows: DiffRow[] = [];
  for (const [key, value] of Object.entries(next.details)) {
    const before = show(key, current.details[key as SnapshotField]);
    const after = show(key, value);
    if (before !== after) rows.push({ key, label: SNAPSHOT_FIELDS[key as SnapshotField], before, after });
  }
  if (next.authors) {
    const before = current.authors.map(authorLine).join("\n");
    const after = next.authors.map(authorLine).join("\n");
    if (before !== after) rows.push({ key: "authors", label: `Authors (${current.authors.length} → ${next.authors.length})`, before, after });
  }
  for (const kind of DECLARATION_KINDS) {
    const value = next.declarations?.[kind];
    if (value === undefined || value === current.declarations[kind]) continue;
    rows.push({ key: `declarations.${kind}`, label: DECLARATION_LABELS[kind], before: current.declarations[kind], after: value });
  }
  return rows;
}
