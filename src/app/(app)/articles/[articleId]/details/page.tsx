import type { Metadata } from "next";
import { Suspense } from "react";
import { getArticle } from "@/lib/dal";
import { PanelSkeleton } from "@/components/ui/primitives";
import { StepShell } from "@/components/article/StepShell";
import { DetailsForm } from "@/components/article/DetailsForm";

export const metadata: Metadata = { title: "Article details" };

async function Content({ params }: { params: PageProps<"/articles/[articleId]/details">["params"] }) {
  const { articleId } = await params;
  const { article, journal } = await getArticle(articleId);
  return (
    <StepShell articleId={article.id} step="details" description="Title, abstract, keywords and publication data. Everything saves as you type.">
      <DetailsForm article={article} journal={journal} />
    </StepShell>
  );
}

export default function Page({ params }: PageProps<"/articles/[articleId]/details">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
