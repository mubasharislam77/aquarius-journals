import type { Metadata } from "next";
import { Suspense } from "react";
import { getArticle, listSupplements } from "@/lib/dal";
import { PanelSkeleton } from "@/components/ui/primitives";
import { StepShell } from "@/components/article/StepShell";
import { SupplementsManager } from "@/components/article/SupplementsManager";

export const metadata: Metadata = { title: "Supplementary files" };

async function Content({ params }: { params: PageProps<"/articles/[articleId]/supplements">["params"] }) {
  const { articleId } = await params;
  const { article } = await getArticle(articleId);
  const supplements = await listSupplements(article.id);
  return (
    <StepShell articleId={article.id} step="supplements" description="Attach data sets and appendices. They are listed in the galley, linked from the JATS XML and packed into the publication ZIP.">
      <SupplementsManager articleId={article.id} initial={supplements} />
    </StepShell>
  );
}

export default function Page({ params }: PageProps<"/articles/[articleId]/supplements">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
