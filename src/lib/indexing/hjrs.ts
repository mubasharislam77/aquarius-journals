import type { Evidence } from "@/lib/indexing/evidence";
import type { JournalProfile, SchemeResult } from "@/lib/indexing/types";

export type Step = { label: string; done: boolean | null | "partly" };
export type HjrsOutlook = { declared: string; likely: "W" | "X" | "Y" | "—"; basis: string; nextTarget: string; steps: Step[] };

const WOS_MAIN = ["Web of Science SCIE", "Web of Science SSCI", "Web of Science AHCI"];

function xRoute(profile: JournalProfile, ev: Evidence): Step[] {
  const intl = ev.authors.known ? Math.round((ev.authors.foreign / ev.authors.known) * 100) : 0;
  const online = !!profile.submissionSystem && !/email/i.test(profile.submissionSystem);
  return [
    { label: `25% international authorship (now ${intl}%)`, done: ev.authors.known ? intl >= 25 : null },
    { label: "Submission, decisions and review in OJS or similar", done: online },
    { label: `No self-institutional papers (now ${ev.perIssue.inHouseArticles})`, done: profile.institution || ev.perIssue.articlesSeen ? ev.perIssue.inHouseArticles === 0 : null },
    { label: `No papers by editors or board members (now ${ev.perIssue.editorPapers})`, done: ev.board.total ? ev.perIssue.editorPapers === 0 : null },
    { label: "Review by well-reputed international experts", done: profile.foreignReviewers },
  ];
}

export function hjrsOutlook(profile: JournalProfile, ev: Evidence, hjrs: SchemeResult): HjrsOutlook {
  const idx = new Set(profile.indexes);
  const declared = profile.hjrsCategory;
  if (WOS_MAIN.some((i) => idx.has(i))) return { declared, likely: "W", basis: "Indexed in Web of Science SCIE, SSCI or AHCI.", nextTarget: "", steps: [] };
  const toW: Step[] = [{ label: "Meet Clarivate’s impact criteria to move from ESCI to SCIE, SSCI or AHCI", done: null }];
  if (idx.has("Web of Science ESCI")) return { declared, likely: "X", basis: "Indexed in Web of Science ESCI.", nextTarget: "W", steps: toW };
  if (idx.has("Scopus")) {
    const steps = xRoute(profile, ev);
    const allDone = steps.every((s) => s.done === true);
    return allDone
      ? { declared, likely: "X", basis: "Pakistani Scopus journal that meets HEC’s extra X conditions.", nextTarget: "W", steps: toW }
      : { declared, likely: "Y", basis: "Scopus-indexed, but not yet meeting HEC’s extra X conditions.", nextTarget: "X", steps };
  }
  const toX: Step[] = [{ label: "Get indexed in Scopus or Web of Science ESCI", done: false }, ...xRoute(profile, ev)];
  if (["DOAJ", "PubMed / MEDLINE"].some((i) => idx.has(i))) return { declared, likely: "Y", basis: "Indexed in DOAJ or MEDLINE/PubMed (HEC category Y since 5 Nov 2025).", nextTarget: "X", steps: toX };
  const open = hjrs.criteria.filter((c) => c.official && (c.status === "missing" || c.status === "partly"));
  if (!open.length) return { declared, likely: "Y", basis: "Meets every HEC mandatory criterion Aquarius can check; the HEC committee makes the final call.", nextTarget: "X", steps: toX };
  return {
    declared,
    likely: declared ? (declared as "W" | "X" | "Y") : "—",
    basis: declared ? `Recorded as category ${declared}; ${open.length} HEC criteria still need work before the next annual call.` : `${open.length} HEC mandatory criteria still need work before you apply in the annual call.`,
    nextTarget: "Y",
    steps: open.slice(0, 6).map((c) => ({ label: c.title, done: c.status === "partly" ? "partly" : false })),
  };
}
