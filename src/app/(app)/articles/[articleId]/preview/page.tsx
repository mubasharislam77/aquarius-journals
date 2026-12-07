import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@/components/ui/primitives";
import { StepShell } from "@/components/article/StepShell";
import { PreviewFrame } from "@/components/article/PreviewFrame";

export const metadata: Metadata = { title: "Preview" };

async function Content({ params }: { params: PageProps<"/articles/[articleId]/preview">["params"] }) {
  const { articleId } = await params;
  return (
    <StepShell articleId={articleId} step="preview" wide description="This is the HTML galley readers will see. It carries Google Scholar tags and prints cleanly to PDF.">
      <PreviewFrame articleId={articleId} />
    </StepShell>
  );
}

export default function PreviewPage({ params }: PageProps<"/articles/[articleId]/preview">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
