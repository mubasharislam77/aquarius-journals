import type { Metadata } from "next";
import { Suspense } from "react";
import { journalReadiness } from "@/lib/indexing/load";
import { hjrsOutlook } from "@/lib/indexing/hjrs";
import { PanelSkeleton, Skeleton } from "@/components/ui/primitives";
import { ReadinessHero } from "@/components/indexing/ReadinessHero";
import { FixNext } from "@/components/indexing/FixNext";
import { HjrsOutlookCard } from "@/components/indexing/HjrsOutlookCard";
import { SchemePanel } from "@/components/indexing/SchemePanel";
import { EvidenceGrid } from "@/components/indexing/EvidenceGrid";
import { JatsMeter } from "@/components/indexing/JatsMeter";
import { ProfilePrompt } from "@/components/indexing/ProfilePrompt";

export const metadata: Metadata = { title: "Indexing readiness" };

async function Readiness({ params }: { params: PageProps<"/journals/[journalId]/indexing">["params"] }) {
  const { journalId } = await params;
  const { user, journal, profile, evidence, schemes, fixes } = await journalReadiness(journalId);
  const outlook = hjrsOutlook(profile, evidence, schemes[0]);
  return (
    <>
      <ReadinessHero name={journal.name} schemes={schemes} outlook={outlook} />
      {!profile.updatedAt && <ProfilePrompt journalId={journal.id} />}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <FixNext fixes={fixes} />
        <HjrsOutlookCard outlook={outlook} />
      </div>
      <EvidenceGrid
        ev={evidence}
        profile={profile}
        jats={
          <Suspense fallback={<Skeleton className="h-8 w-full" />}>
            <JatsMeter journalId={journal.id} userId={user.id} />
          </Suspense>
        }
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[repeat(2,minmax(0,1fr))]">
        {schemes.map((s) => (
          <SchemePanel key={s.id} scheme={s} />
        ))}
      </div>
    </>
  );
}

export default function IndexingPage({ params }: PageProps<"/journals/[journalId]/indexing">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Readiness params={params} />
    </Suspense>
  );
}
