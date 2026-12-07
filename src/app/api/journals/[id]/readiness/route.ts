import type { NextRequest } from "next/server";
import { toJournalDTO } from "@/lib/dto";
import { readinessFor } from "@/lib/indexing/load";
import { hjrsOutlook } from "@/lib/indexing/hjrs";
import { jatsSample } from "@/lib/indexing/jats";
import { readinessReport, REPORT_CSP } from "@/lib/indexing/report";
import { AccessError, requireJournalMember } from "@/app/actions/access";
import { institutionSealDataUri } from "@/lib/institution-assets";

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/journals/[id]/readiness">) {
  const { id } = await ctx.params;
  try {
    const { userId, journal: doc } = await requireJournalMember(id);
    const journal = toJournalDTO({ ...doc.toObject(), logo: undefined } as never, userId);
    const [readiness, jats, seal] = await Promise.all([readinessFor(journal), jatsSample(journal.id, userId), institutionSealDataUri()]);
    const outlook = hjrsOutlook(readiness.profile, readiness.evidence, readiness.schemes[0]);
    const html = readinessReport(readiness, outlook, jats, new Date(), seal);
    return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": REPORT_CSP, "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof AccessError) return new Response("Not found", { status: 404 });
    throw error;
  }
}
