import { Suspense } from "react";
import { journalArticles } from "@/lib/dal";
import { Skeleton } from "@/components/ui/primitives";
import { JournalHeader } from "@/components/journal/JournalHeader";

async function Header({ params }: { params: LayoutProps<"/journals/[journalId]">["params"] }) {
  const { journalId } = await params;
  const { journal, articles } = await journalArticles(journalId);
  return <JournalHeader journal={journal} articles={articles} />;
}

export default function JournalLayout({ children, params }: LayoutProps<"/journals/[journalId]">) {
  return (
    <>
      <Suspense fallback={<Skeleton className="h-64 rounded-none" />}>
        <Header params={params} />
      </Suspense>
      {children}
    </>
  );
}
