import type { Metadata } from "next";
import { Suspense } from "react";
import { Eye } from "lucide-react";
import { getBoard } from "@/lib/workflow-data";
import { can } from "@/lib/permissions";
import { PageHeader, Skeleton } from "@/components/ui/primitives";
import { Board } from "@/components/board/Board";
import { RoleChip } from "@/components/team/Avatar";

export const metadata: Metadata = { title: "Workflow board" };

async function BoardView({ params }: { params: PageProps<"/journals/[journalId]/board">["params"] }) {
  const { journalId } = await params;
  const { user, journal, articles, members } = await getBoard(journalId);
  return (
    <>
      <PageHeader
        eyebrow="Workflow"
        title="Production board"
        description="Every article by production stage. Assign people, set due dates and move work along as it progresses."
        actions={<RoleChip role={journal.role} className="text-xs" />}
      />
      {!can(journal.role, "article.move") && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          <Eye className="size-3.5" /> You can view the board but not move articles.
        </p>
      )}
      <div className="mt-6">
        <Board articles={articles} members={members} role={journal.role} userId={user.id} />
      </div>
    </>
  );
}

function BoardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-64" />
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-80 w-[260px] shrink-0 xl:flex-1" />
        ))}
      </div>
    </div>
  );
}

export default function BoardPage({ params }: PageProps<"/journals/[journalId]/board">) {
  return (
    <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8">
      <Suspense fallback={<BoardSkeleton />}>
        <BoardView params={params} />
      </Suspense>
    </main>
  );
}
