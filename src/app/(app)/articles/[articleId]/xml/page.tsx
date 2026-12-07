import type { Metadata } from "next";
import { Suspense } from "react";
import { getArticleBundle } from "@/lib/dal";
import { generatedXml, slugify } from "@/lib/export/build";
import { PanelSkeleton } from "@/components/ui/primitives";
import { StepShell } from "@/components/article/StepShell";
import { XmlWorkspace } from "@/components/article/XmlWorkspace";

export const metadata: Metadata = { title: "XML workspace" };

async function Content({ params }: { params: PageProps<"/articles/[articleId]/xml">["params"] }) {
  const { articleId } = await params;
  const { bundle } = await getArticleBundle(articleId);
  const { article } = bundle;
  return (
    <StepShell articleId={article.id} step="xml" wide description="See the exact JATS XML that will be exported, validate it against the official schema, and make last-mile fixes by hand if you need to.">
      <XmlWorkspace articleId={article.id} generated={generatedXml(bundle)} source={article.xmlSource} fileName={`${slugify(article.title)}.xml`} />
    </StepShell>
  );
}

export default function Page({ params }: PageProps<"/articles/[articleId]/xml">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
