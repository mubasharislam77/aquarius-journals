import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, Eye } from "lucide-react";
import { articleProgress, getArticle } from "@/lib/dal";
import { ButtonLink, Skeleton } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/ui/status";
import { StepNav } from "@/components/article/StepNav";
import { ArticleDiscussion } from "@/components/activity/ArticleDiscussion";

async function ArticleHeader({ params }: { params: LayoutProps<"/articles/[articleId]">["params"] }) {
  const { articleId } = await params;
  const { article, journal } = await getArticle(articleId);
  return (
    <div className="relative flex items-start justify-between gap-3 sm:items-center">
      <span className="absolute top-0 -left-4 h-full w-1 rounded-r-full sm:-left-8" style={{ background: journal.accent }} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 text-xs text-slate-500">
          <Link href={`/journals/${journal.id}`} className="truncate hover:text-slate-800">
            {journal.name}
          </Link>
          <ChevronRight className="size-3 shrink-0" />
          <span className="truncate">Article</span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h1 className="line-clamp-2 min-w-0 text-[15px] font-semibold text-slate-900 sm:line-clamp-1 sm:text-[17px]">{article.title || "Untitled article"}</h1>
          <StatusBadge status={article.status} />
          {article.xmlSource.enabled && (
            <Link href={`/articles/${article.id}/xml`} className="inline-flex shrink-0 items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100">
              Hand-edited XML in use
            </Link>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Suspense fallback={<Skeleton className="h-8 w-9 sm:w-28" />}>
          <ArticleDiscussion articleId={article.id} />
        </Suspense>
        <ButtonLink href={`/articles/${article.id}/preview`} variant="secondary" size="sm" className="shrink-0" aria-label="Preview">
          <Eye className="size-3.5" /> <span className="hidden sm:inline">Preview</span>
        </ButtonLink>
      </div>
    </div>
  );
}

async function Steps({ params }: { params: LayoutProps<"/articles/[articleId]">["params"] }) {
  const { articleId } = await params;
  await getArticle(articleId);
  const summary = await articleProgress(articleId);
  return <StepNav done={summary?.done ?? {}} progress={summary?.progress ?? 0} />;
}

export default function ArticleLayout({ children, params }: LayoutProps<"/articles/[articleId]">) {
  return (
    <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
      <Suspense fallback={<div className="hidden w-64 shrink-0 border-r border-slate-200/70 lg:block" />}>
        <Steps params={params} />
      </Suspense>
      <div className="min-w-0 flex-1">
        <div className="border-b border-slate-200/70 bg-white/50 px-4 py-3 sm:px-8 sm:py-4">
          <Suspense
            fallback={
              <div className="space-y-2">
                <Skeleton className="h-3 w-40" />
                <Skeleton className="h-5 w-80" />
              </div>
            }
          >
            <ArticleHeader params={params} />
          </Suspense>
        </div>
        <div className="px-3 py-6 sm:px-8 sm:py-8">{children}</div>
      </div>
    </div>
  );
}
