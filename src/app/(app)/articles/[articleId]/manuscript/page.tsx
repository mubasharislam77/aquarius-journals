import type { Metadata } from "next";
import { Suspense } from "react";
import { getArticle } from "@/lib/dal";
import { PanelSkeleton } from "@/components/ui/primitives";
import { StepShell } from "@/components/article/StepShell";
import { ManuscriptEditor } from "@/components/article/ManuscriptEditor";
import { langScope } from "@/components/article/rtl/langScope";

export const metadata: Metadata = { title: "Manuscript" };

async function Content({ params }: { params: PageProps<"/articles/[articleId]/manuscript">["params"] }) {
  const { articleId } = await params;
  const { article } = await getArticle(articleId);
  return (
    <StepShell articleId={article.id} step="manuscript" wide description="Edit the body like a document. Enter starts a new paragraph, / inserts headings, lists, tables, figures and equations. Hover a block for more tools.">
      <div {...langScope(article.language)}>
        <ManuscriptEditor articleId={article.id} initial={article.body} equations={article.equations} footnotes={article.footnotes} />
      </div>
    </StepShell>
  );
}

export default function Page({ params }: PageProps<"/articles/[articleId]/manuscript">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
