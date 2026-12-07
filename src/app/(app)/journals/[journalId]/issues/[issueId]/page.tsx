import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft } from "lucide-react";
import { getIssue } from "@/lib/dal";
import { issueLabel } from "@/lib/issues";
import { Badge, PanelSkeleton, Skeleton } from "@/components/ui/primitives";
import { IssuePublishCard } from "@/components/publish/IssuePublishCard";
import { IssueBuilder } from "@/components/issues/IssueBuilder";

export const metadata: Metadata = { title: "Issue builder" };

async function Builder({ params }: { params: PageProps<"/journals/[journalId]/issues/[issueId]">["params"] }) {
  const { journalId, issueId } = await params;
  const { journal, issue, articles, taken } = await getIssue(journalId, issueId);
  return (
    <>
      <Link href={`/journals/${journal.id}/issues`} className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ChevronLeft className="size-4" /> All issues
      </Link>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{issueLabel(issue)}</h1>
        <Badge tone={issue.status === "published" ? "green" : "slate"}>{issue.status === "published" ? "Published" : "Planning"}</Badge>
      </div>
      <IssueBuilder key={issue.updatedAt} journal={journal} issue={issue} articles={articles} taken={Object.fromEntries(taken)} />
      <Suspense fallback={<Skeleton className="mt-8 h-96 w-full" />}>
        <IssuePublishCard issueId={issue.id} />
      </Suspense>
    </>
  );
}

export default function IssueBuilderPage({ params }: PageProps<"/journals/[journalId]/issues/[issueId]">) {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">
      <Suspense fallback={<PanelSkeleton />}>
        <Builder params={params} />
      </Suspense>
    </main>
  );
}
