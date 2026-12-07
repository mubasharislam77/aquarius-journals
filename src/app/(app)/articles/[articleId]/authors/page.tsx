import type { Metadata } from "next";
import { Suspense } from "react";
import { getArticle } from "@/lib/dal";
import { PanelSkeleton } from "@/components/ui/primitives";
import { StepShell } from "@/components/article/StepShell";
import { AuthorsEditor } from "@/components/article/AuthorsEditor";

export const metadata: Metadata = { title: "Authors" };

async function Content({ params }: { params: PageProps<"/articles/[articleId]/authors">["params"] }) {
  const { articleId } = await params;
  const { article } = await getArticle(articleId);
  return (
    <StepShell articleId={article.id} step="authors" description="Byline order, affiliations, ORCID iDs and each author’s contribution roles.">
      <AuthorsEditor articleId={article.id} initial={article.authors} />
    </StepShell>
  );
}

export default function Page({ params }: PageProps<"/articles/[articleId]/authors">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
