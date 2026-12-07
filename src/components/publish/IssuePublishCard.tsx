import { Layers } from "lucide-react";
import { publishSummary } from "@/lib/export/ojs-summary";
import { PublishWorkspace } from "@/components/publish/PublishWorkspace";

export async function IssuePublishCard({ issueId }: { issueId: string }) {
  const data = await publishSummary("issue", issueId);
  if (!data) return null;
  return (
    <section className="mt-8" aria-labelledby="issue-publish-heading">
      <div className="mb-4 flex items-center gap-3">
        <div className="grid size-9 place-items-center rounded-xl bg-violet-50 text-violet-700 ring-1 ring-violet-200">
          <Layers className="size-4" />
        </div>
        <div className="min-w-0">
          <h2 id="issue-publish-heading" className="text-lg font-semibold tracking-tight text-slate-900">
            Publish the issue
          </h2>
          <p className="text-sm text-slate-500">One OJS import for the whole issue, and one Crossref deposit for all its DOIs. Uses the saved order and page numbers.</p>
        </div>
      </div>
      <PublishWorkspace summary={data.summary} history={data.history} />
    </section>
  );
}
