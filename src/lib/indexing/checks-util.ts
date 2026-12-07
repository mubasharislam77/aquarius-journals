import type { JournalDTO } from "@/lib/types";
import type { Assessment, FixLink, JournalProfile, Status } from "@/lib/indexing/types";
import type { Evidence, Gap } from "@/lib/indexing/evidence";

export type Ctx = { journal: JournalDTO; profile: JournalProfile; ev: Evidence };
export type Params = { min?: number; max?: number; years?: number; indexes?: string[]; note?: string; blind?: boolean };
export type Check = (ctx: Ctx, p: Params) => Assessment;

export const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

export function byShare(share: number, target: number, evidence: string, fix?: FixLink, partlyFrom = 0.5): Assessment {
  const status: Status = share >= target ? "met" : share >= target * partlyFrom && share > 0 ? "partly" : "missing";
  return { status, evidence, fix: status === "met" ? undefined : fix };
}

export const links = {
  settings: (c: Ctx, label = "Open journal settings"): FixLink => ({ label, href: `/journals/${c.journal.id}/settings` }),
  profile: (c: Ctx, section: string, label = "Complete the journal profile"): FixLink => ({ label, href: `/journals/${c.journal.id}/indexing/profile#${section}` }),
  issues: (c: Ctx, label = "Plan and publish issues"): FixLink => ({ label, href: `/journals/${c.journal.id}/issues` }),
  articles: (c: Ctx, label = "Open the articles"): FixLink => ({ label, href: `/journals/${c.journal.id}` }),
  gap: (c: Ctx, gap: Gap, step: string, label: string): FixLink => {
    const id = c.ev.gaps[gap];
    return id ? { label, href: `/articles/${id}/${step}` } : links.articles(c, label);
  },
};

export function noArticles(c: Ctx): Assessment | null {
  return c.ev.scopeCount ? null : { status: "unknown", evidence: "No articles yet, so this can’t be measured.", fix: links.articles(c, "Add your first article") };
}

export const scopeLabel = (c: Ctx) => (c.ev.scope === "published" ? `${c.ev.scopeCount} published articles` : `${c.ev.scopeCount} articles in production (none marked published yet)`);

export const cannotAssess = (_: Ctx, p: Params): Assessment => ({ status: "unknown", evidence: p.note ?? "Needs citation data that only the indexing database holds." });
