import type { Metadata } from "next";
import { Suspense } from "react";
import { FileUp } from "lucide-react";
import { journalArticles } from "@/lib/dal";
import { PanelSkeleton } from "@/components/ui/primitives";
import { ArticleTable } from "@/components/app/ArticleTable";
import { NewArticleButton } from "@/components/app/NewArticleButton";
import { can } from "@/lib/permissions";

export const metadata: Metadata = { title: "Journal" };

async function Articles({ params }: { params: PageProps<"/journals/[journalId]">["params"] }) {
  const { journalId } = await params;
  const { journal, articles } = await journalArticles(journalId);
  if (!articles.length) {
    return (
      <div className="aq-dots flex flex-col items-center rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-slate-200/80">
        <span className="grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-aqua-400 to-indigo-500 text-white shadow-lg shadow-aqua-500/20">
          <FileUp className="size-7" />
        </span>
        <h2 className="mt-5 text-lg font-semibold text-slate-900">Start your first article</h2>
        <p className="mt-1 max-w-md text-sm text-slate-500">Create an article, then drop in the author’s Word or PDF file. Aquarius finds the structure, and you review it in one screen.</p>
        <div className="mt-6">
          {can(journal.role, "article.create") && <NewArticleButton journalId={journal.id} size="lg" />}
        </div>
      </div>
    );
  }
  return <ArticleTable rows={articles} />;
}

export default function JournalPage({ params }: PageProps<"/journals/[journalId]">) {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">
      <Suspense fallback={<PanelSkeleton />}>
        <Articles params={params} />
      </Suspense>
    </main>
  );
}
