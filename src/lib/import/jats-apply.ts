import { AuthorsSchema, DeclarationsSchema, DetailsSchema, ReferencesSchema } from "@/lib/schemas";
import type { Declarations } from "@/lib/types";
import type { JatsResult } from "@/lib/import/jats";

const LABELS: Record<string, string> = {
  title: "title",
  subtitle: "subtitle",
  abstract: "abstract",
  keywords: "keywords",
  doi: "DOI",
  volume: "volume",
  issue: "issue",
  fpage: "pages",
  elocationId: "article number",
  received: "received date",
  accepted: "accepted date",
  published: "published date",
  license: "licence",
  articleType: "article type",
  language: "language",
};

export function jatsUpdates(result: JatsResult, currentDeclarations: Partial<Declarations>) {
  const set: Record<string, unknown> = {};
  const filled: string[] = [];
  const { authors, ...details } = result.front;
  const present = Object.fromEntries(Object.entries(details).filter(([, v]) => (Array.isArray(v) ? v.length : v)));
  const shape = DetailsSchema.shape;
  for (const [key, value] of Object.entries(present)) {
    const field = shape[key as keyof typeof shape];
    const parsed = field?.safeParse(value);
    if (!parsed?.success) continue;
    set[key] = parsed.data;
    if (LABELS[key]) filled.push(LABELS[key]);
  }
  const people = AuthorsSchema.safeParse(authors);
  if (people.success && people.data.length) {
    set.authors = people.data;
    filled.push(`${people.data.length} author${people.data.length === 1 ? "" : "s"}`);
  }
  const refs = ReferencesSchema.safeParse(result.references);
  if (refs.success && refs.data.length) {
    set.references = refs.data;
    filled.push(`${refs.data.length} reference${refs.data.length === 1 ? "" : "s"}`);
  }
  const kinds = Object.keys(result.declarations).filter((k) => result.declarations[k as keyof Declarations]);
  const declarations = DeclarationsSchema.safeParse({ ...currentDeclarations, ...result.declarations });
  if (kinds.length && declarations.success) {
    set.declarations = declarations.data;
    filled.push(`${kinds.length} declaration${kinds.length === 1 ? "" : "s"}`);
  }
  return { set, filled };
}
