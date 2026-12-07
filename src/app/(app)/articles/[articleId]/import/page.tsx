import type { Metadata } from "next";
import { Suspense } from "react";
import { getArticle } from "@/lib/dal";
import { PanelSkeleton } from "@/components/ui/primitives";
import { StepShell } from "@/components/article/StepShell";
import { ImportPanel } from "@/components/article/ImportPanel";

export const metadata: Metadata = { title: "Import manuscript" };

async function Content({ params }: { params: PageProps<"/articles/[articleId]/import">["params"] }) {
  const { articleId } = await params;
  const { article } = await getArticle(articleId);
  const last = article.importedAt
    ? `${article.sourceName} · ${new Date(article.importedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}`
    : null;
  return (
    <StepShell
      articleId={article.id}
      step="import"
      description="Upload the author’s manuscript. Aquarius detects the title, authors, abstract, sections, tables, figures and references, and you review them next."
    >
      <ImportPanel articleId={article.id} hasContent={article.blocks.length > 0} lastImport={last} />
    </StepShell>
  );
}

export default function ImportPage({ params }: PageProps<"/articles/[articleId]/import">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
