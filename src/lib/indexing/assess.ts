import { CHECKS } from "@/lib/indexing/checks";
import type { Ctx } from "@/lib/indexing/checks-util";
import { SCHEMES } from "@/lib/indexing/schemes";
import type { FixItem, SchemeResult, Status } from "@/lib/indexing/types";

export const STATUS_VALUE: Record<Status, number> = { met: 1, partly: 0.5, missing: 0, unknown: 0 };

export function assess(ctx: Ctx): { schemes: SchemeResult[]; fixes: FixItem[] } {
  const fixes = new Map<string, FixItem>();
  const schemes = SCHEMES.map((scheme): SchemeResult => {
    const criteria = scheme.criteria.map((c) => {
      const result = CHECKS[c.check](ctx, c.params ?? {});
      if (result.fix && result.status !== "met") {
        const key = `${result.fix.label}:${result.fix.href}`;
        const gain = c.weight * (1 - STATUS_VALUE[result.status]) * (result.status === "unknown" ? 0.5 : 1);
        const item = fixes.get(key) ?? { key, title: result.fix.label, impact: 0, schemes: [], status: result.status, fix: result.fix, evidence: result.evidence };
        item.impact += gain;
        if (!item.schemes.includes(scheme.short)) item.schemes.push(scheme.short);
        fixes.set(key, item);
      }
      return { id: c.id, title: c.title, requirement: c.requirement, weight: c.weight, official: c.official !== false, ...result };
    });
    const assessed = criteria.filter((c) => c.status !== "unknown");
    const total = assessed.reduce((n, c) => n + c.weight, 0);
    const got = assessed.reduce((n, c) => n + c.weight * STATUS_VALUE[c.status], 0);
    return {
      id: scheme.id,
      name: scheme.name,
      short: scheme.short,
      summary: scheme.summary,
      sources: scheme.sources,
      notes: scheme.notes,
      checkedOn: scheme.checkedOn,
      score: total ? Math.round((got / total) * 100) : 0,
      assessed: assessed.length,
      met: criteria.filter((c) => c.status === "met").length,
      total: criteria.length,
      criteria,
    };
  });
  return { schemes, fixes: [...fixes.values()].sort((a, b) => b.impact - a.impact) };
}
