import { Suspense } from "react";
import { IndexingNav } from "@/components/indexing/IndexingNav";
import { Skeleton } from "@/components/ui/primitives";

export default function IndexingLayout({ children }: LayoutProps<"/journals/[journalId]/indexing">) {
  return (
    <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <Suspense fallback={<Skeleton className="h-10 w-72" />}>
        <IndexingNav />
      </Suspense>
      {children}
    </main>
  );
}
