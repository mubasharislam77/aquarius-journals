import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getArticle } from "@/lib/dal";
import { PanelSkeleton } from "@/components/ui/primitives";

async function Go({ params }: { params: PageProps<"/articles/[articleId]">["params"] }) {
  const { articleId } = await params;
  const { article } = await getArticle(articleId);
  redirect(`/articles/${articleId}/${article.body.length || article.title ? "details" : "import"}`);
  return null;
}

export default function ArticleIndex({ params }: PageProps<"/articles/[articleId]">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Go params={params} />
    </Suspense>
  );
}
