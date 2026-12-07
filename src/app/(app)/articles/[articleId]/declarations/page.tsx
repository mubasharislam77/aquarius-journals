import type { Metadata } from "next";
import { Suspense } from "react";
import { getArticle } from "@/lib/dal";
import { PanelSkeleton } from "@/components/ui/primitives";
import { StepShell } from "@/components/article/StepShell";
import { DeclarationsEditor } from "@/components/article/DeclarationsEditor";

export const metadata: Metadata = { title: "Declarations" };

async function Content({ params }: { params: PageProps<"/articles/[articleId]/declarations">["params"] }) {
  const { articleId } = await params;
  const { article } = await getArticle(articleId);
  return (
    <StepShell articleId={article.id} step="declarations" description="Statements indexers and funders expect. Use a template, then adjust.">
      <DeclarationsEditor articleId={article.id} initial={article.declarations} authors={article.authors} />
    </StepShell>
  );
}

export default function Page({ params }: PageProps<"/articles/[articleId]/declarations">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
