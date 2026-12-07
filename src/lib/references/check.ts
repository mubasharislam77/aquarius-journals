import type { Reference } from "@/lib/types";
import { isValidDoi } from "@/lib/references/parse";

export const REF_ISSUES = {
  "missing-authors": "No authors",
  "missing-title": "No title",
  "missing-year": "No year",
  "missing-source": "No source",
  "missing-doi": "No DOI",
  "malformed-doi": "Malformed DOI",
  duplicate: "Duplicate",
  "not-cited": "Not cited in text",
} as const;
export type RefIssue = keyof typeof REF_ISSUES;

export const SOFT_ISSUES: RefIssue[] = ["missing-doi"];

export type RefCheck = { ref: Reference; index: number; issues: RefIssue[] };

export function duplicateIds(refs: Reference[]) {
  const seen = new Set<string>();
  const out = new Set<string>();
  for (const r of refs) {
    const key = (r.doi || `${r.title}|${r.year}`).toLowerCase().replace(/\W/g, "");
    if (key.length < 5) continue;
    if (seen.has(key)) out.add(r.id);
    seen.add(key);
  }
  return out;
}

export function issuesOf(ref: Reference, duplicate: boolean, cited?: Set<string>): RefIssue[] {
  const issues: RefIssue[] = [];
  if (!ref.authors.length) issues.push("missing-authors");
  if (!ref.title.trim()) issues.push("missing-title");
  if (!ref.year.trim()) issues.push("missing-year");
  if (!ref.source.trim()) issues.push("missing-source");
  if (!ref.doi.trim()) issues.push("missing-doi");
  else if (!isValidDoi(ref.doi)) issues.push("malformed-doi");
  if (duplicate) issues.push("duplicate");
  if (cited && !cited.has(ref.id)) issues.push("not-cited");
  return issues;
}

export function checkReferences(refs: Reference[], cited?: Set<string>): RefCheck[] {
  const dupes = duplicateIds(refs);
  return refs.map((ref, index) => ({ ref, index, issues: issuesOf(ref, dupes.has(ref.id), cited) }));
}

export function issueCounts(rows: RefCheck[]) {
  const counts = Object.fromEntries(Object.keys(REF_ISSUES).map((k) => [k, 0])) as Record<RefIssue, number>;
  for (const row of rows) for (const i of row.issues) counts[i]++;
  return counts;
}

export const needsAttention = (row: RefCheck) => row.issues.some((i) => !SOFT_ISSUES.includes(i));
