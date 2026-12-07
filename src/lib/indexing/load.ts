import "server-only";
import { cache } from "react";
import type { JournalDTO } from "@/lib/types";
import { getJournal } from "@/lib/dal";
import { computeEvidence, type Evidence } from "@/lib/indexing/evidence";
import { loadProfile, loadProfiles } from "@/lib/indexing/profile";
import { assess } from "@/lib/indexing/assess";
import { EMPTY_PROFILE, type FixItem, type JournalProfile, type SchemeResult } from "@/lib/indexing/types";

export type Readiness = { journal: JournalDTO; profile: JournalProfile; evidence: Evidence; schemes: SchemeResult[]; fixes: FixItem[] };

export async function readinessFor(journal: JournalDTO, profile?: JournalProfile): Promise<Readiness> {
  const p = profile ?? (await loadProfile(journal.id));
  const evidence = await computeEvidence(journal, p);
  return { journal, profile: p, evidence, ...assess({ journal, profile: p, ev: evidence }) };
}

export const journalReadiness = cache(async function journalReadiness(journalId: string) {
  const { user, journal } = await getJournal(journalId);
  return { user, ...(await readinessFor(journal)) };
});

export async function portfolioReadiness(journals: JournalDTO[]) {
  const profiles = await loadProfiles(journals.map((j) => j.id));
  return Promise.all(journals.map((j) => readinessFor(j, profiles.get(j.id) ?? EMPTY_PROFILE)));
}
