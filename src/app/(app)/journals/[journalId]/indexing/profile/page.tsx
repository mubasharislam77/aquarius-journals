import type { Metadata } from "next";
import { Suspense } from "react";
import { getJournal } from "@/lib/dal";
import { loadProfile } from "@/lib/indexing/profile";
import { PageHeader, PanelSkeleton } from "@/components/ui/primitives";
import { ProfileEditor } from "@/components/indexing/profile/ProfileEditor";

export const metadata: Metadata = { title: "Journal profile" };

async function Profile({ params }: { params: PageProps<"/journals/[journalId]/indexing/profile">["params"] }) {
  const { journalId } = await params;
  const { journal } = await getJournal(journalId);
  const profile = await loadProfile(journal.id);
  return (
    <>
      <PageHeader eyebrow="Indexing" title="Journal profile" description="What HEC, Scopus, Web of Science and DOAJ look for that Aquarius can’t read from your articles. Changes save automatically." />
      <ProfileEditor journalId={journal.id} initial={profile} homepage={journal.homepage} />
    </>
  );
}

export default function ProfilePage({ params }: PageProps<"/journals/[journalId]/indexing/profile">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Profile params={params} />
    </Suspense>
  );
}
