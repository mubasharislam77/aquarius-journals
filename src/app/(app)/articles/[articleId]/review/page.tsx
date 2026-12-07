import type { Metadata } from "next";
import { Suspense } from "react";
import { getArticle } from "@/lib/dal";
import { PanelSkeleton } from "@/components/ui/primitives";
import { StepShell } from "@/components/article/StepShell";
import { ReviewEditor } from "@/components/article/ReviewEditor";

export const metadata: Metadata = { title: "Review structure" };

async function Content({ params }: { params: PageProps<"/articles/[articleId]/review">["params"] }) {
  const { articleId } = await params;
  const { article } = await getArticle(articleId);
  return (
    <StepShell
      articleId={article.id}
      step="review"
      wide
      description="Check the role Aquarius gave each block of the manuscript. Fix anything misread, then apply it to the article."
    >
      <ReviewEditor
        articleId={article.id}
        initial={article.blocks}
        equations={article.equations}
        footnotes={article.footnotes}
        warnings={article.importWarnings}
        sourceName={article.sourceName}
        language={article.language}
      />
    </StepShell>
  );
}

export default function ReviewPage({ params }: PageProps<"/articles/[articleId]/review">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
