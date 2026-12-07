import type { Metadata } from "next";
import { Suspense } from "react";
import { getArticle } from "@/lib/dal";
import { PanelSkeleton } from "@/components/ui/primitives";
import { StepShell } from "@/components/article/StepShell";
import { ReferencesEditor } from "@/components/article/ReferencesEditor";

export const metadata: Metadata = { title: "References" };

async function Content({ params }: { params: PageProps<"/articles/[articleId]/references">["params"] }) {
  const { articleId } = await params;
  const { article, journal } = await getArticle(articleId);
  return (
    <StepShell articleId={article.id} step="references" description="Every reference is parsed into fields, so it can be shown in any style and linked from the text.">
      <ReferencesEditor articleId={article.id} initial={article.references} journalStyle={journal.citationStyle} />
    </StepShell>
  );
}

export default function Page({ params }: PageProps<"/articles/[articleId]/references">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
