import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Layers } from "lucide-react";
import { journalArticles, listIssues } from "@/lib/dal";
import { issueLabel, placements } from "@/lib/issues";
import { Badge, PageHeader, PanelSkeleton } from "@/components/ui/primitives";
import { NewIssueButton } from "@/components/issues/NewIssueButton";

export const metadata: Metadata = { title: "Issues" };

async function Issues({ params }: { params: PageProps<"/journals/[journalId]/issues">["params"] }) {
  const { journalId } = await params;
  const { journal, issues } = await listIssues(journalId);
  const { articles } = await journalArticles(journalId);
  const unassigned = articles.filter((a) => !issues.some((i) => i.articles.some((x) => x.articleId === a.id))).length;
  return (
    <>
      <PageHeader
        eyebrow="Issues"
        title="Plan and publish issues"
        description="Collect articles into an issue, set the order, and Aquarius numbers the pages and writes volume, issue and pages into every article."
        actions={<NewIssueButton journalId={journal.id} />}
      />
      {unassigned > 0 && issues.length > 0 && (
        <p className="mt-4 inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
          {unassigned} article{unassigned === 1 ? " is" : "s are"} not in any issue yet
        </p>
      )}
      {!issues.length ? (
        <div className="aq-dots mt-8 flex flex-col items-center rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-slate-200/80">
          <span className="grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-violet-400 to-aqua-500 text-white shadow-lg">
            <Layers className="size-7" />
          </span>
          <h2 className="mt-5 text-lg font-semibold text-slate-900">No issues yet</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">Create the first issue. You’ll pick articles, drag them into order, and get page numbers and a printable issue automatically.</p>
          <div className="mt-6">
            <NewIssueButton journalId={journal.id} size="lg" />
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {issues.map((i) => {
            const last = placements(i).at(-1);
            const pages = i.numbering === "pages" && last ? `pp. ${i.startPage}–${last.lpage}` : `${i.articles.length} e-locators`;
            return (
              <Link key={i.id} href={`/journals/${journal.id}/issues/${i.id}`} className="group aq-card-hover block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/80">
                <div className="aq-keep relative aspect-[4/3] overflow-hidden p-5 text-white" style={{ background: `linear-gradient(150deg, ${journal.accent}, #0a1730 85%)` }}>
                  <div className="aq-waves absolute inset-0" />
                  <div className="relative flex h-full flex-col">
                    <span className="text-[11px] font-medium tracking-[0.18em] text-white/70 uppercase">{journal.abbreviation || journal.name}</span>
                    <span className="mt-auto text-4xl font-semibold tracking-tight">
                      {i.volume ? `Vol. ${i.volume}` : "Issue"}
                      {i.issue && <span className="text-white/70"> · {i.issue}</span>}
                    </span>
                    <span className="mt-1 text-sm text-white/80">{i.title || i.year || "Untitled"}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 px-5 py-3.5 text-xs text-slate-500">
                  <span>
                    {i.articles.length} article{i.articles.length === 1 ? "" : "s"} · {i.articles.length ? pages : "empty"}
                  </span>
                  <Badge tone={i.status === "published" ? "green" : "slate"}>{i.status === "published" ? "Published" : "Planning"}</Badge>
                </div>
                <span className="sr-only">{issueLabel(i)}</span>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}

export default function IssuesPage({ params }: PageProps<"/journals/[journalId]/issues">) {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">
      <Suspense fallback={<PanelSkeleton />}>
        <Issues params={params} />
      </Suspense>
    </main>
  );
}
