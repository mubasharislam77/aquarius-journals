import { Rocket } from "lucide-react";
import { publishSummary } from "@/lib/export/ojs-summary";
import { PublishWorkspace } from "@/components/publish/PublishWorkspace";

export async function PublishPanel({ articleId }: { articleId: string }) {
  const data = await publishSummary("article", articleId);
  if (!data) return null;
  return (
    <section className="mt-10" aria-labelledby="publish-heading">
      <div className="mb-4 flex items-center gap-3">
        <div className="grid size-9 place-items-center rounded-xl bg-aqua-50 text-aqua-700 ring-1 ring-aqua-100">
          <Rocket className="size-4" />
        </div>
        <div className="min-w-0">
          <h2 id="publish-heading" className="text-lg font-semibold tracking-tight text-slate-900">
            Publish &amp; register
          </h2>
          <p className="text-sm text-slate-500">Send this article to OJS and register its DOI with Crossref.</p>
        </div>
      </div>
      <PublishWorkspace summary={data.summary} history={data.history} />
    </section>
  );
}
