import "server-only";
import { User } from "@/lib/models";
import { can } from "@/lib/permissions";
import { loadScope } from "@/lib/export/ojs-scope";
import { crossrefPlan, ojsPlan } from "@/lib/export/ojs-prepare";
import { isConfigured, readIntegration, toIntegrationView } from "@/lib/export/ojs-settings";
import { loadHistory } from "@/lib/export/ojs-history";
import type { PublishHistory, PublishScope, ScopeSummary } from "@/lib/export/ojs-types";
import type { MemberRole } from "@/lib/types";
import { AccessError } from "@/app/actions/access";

export async function publishSummary(scope: PublishScope, id: string): Promise<{ summary: ScopeSummary; history: PublishHistory } | null> {
  try {
    const data = await loadScope(scope, id, "article.view");
    const view = toIntegrationView(await readIntegration(data.journalId));
    const user = await User.findById(data.userId).select("email").lean();
    const cross = crossrefPlan(data, view, user?.email ?? "");
    const ojs = ojsPlan(data, view);
    const role = data.journal.role as MemberRole;
    return {
      summary: {
        scope,
        id,
        journalId: data.journalId,
        canManage: role === "owner",
        canPublish: can(role, "article.publish"),
        canExport: can(role, "article.export"),
        configured: isConfigured(view),
        ojsVersion: view.ojs.version,
        testMode: view.crossref.testMode,
        dois: cross.dois,
        resourceUrls: cross.items.map((i) => i.resourceUrl),
        crossrefProblems: cross.problems,
        ojsProblems: ojs.problems,
        articleCount: data.bundles.length,
      },
      history: await loadHistory(scope, data.id),
    };
  } catch (error) {
    if (error instanceof AccessError) return null;
    throw error;
  }
}
