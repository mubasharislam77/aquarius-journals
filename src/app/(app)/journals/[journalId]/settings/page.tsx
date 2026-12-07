import type { Metadata } from "next";
import { Suspense } from "react";
import { getJournal } from "@/lib/dal";
import { getInstitution } from "@/lib/institution";
import { updateJournal } from "@/app/actions/journals";
import { JournalForm } from "@/components/app/JournalForm";
import { LogoUploader } from "@/components/journal/LogoUploader";
import { BackupCard } from "@/components/journal/BackupCard";
import { monogram } from "@/components/dashboard/JournalCard";
import { PageHeader, PanelSkeleton } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Journal settings" };

async function Settings({ params }: { params: PageProps<"/journals/[journalId]/settings">["params"] }) {
  const { journalId } = await params;
  const { journal } = await getJournal(journalId);
  const institution = getInstitution();
  return (
    <>
      <PageHeader eyebrow="Settings" title="Journal settings" description="These defaults apply to every article you produce for this journal." />
      <div className="mt-6">
        {journal.role === "owner" ? (
          <div className="space-y-6">
            <LogoUploader journalId={journal.id} hasLogo={journal.hasLogo} version={journal.logoVersion} monogram={monogram(journal)} accent={journal.accent} institution={institution ? { shortName: institution.shortName, logo: institution.sealPng } : null} />
            <JournalForm key={journal.logoVersion} action={updateJournal.bind(null, journal.id)} journal={journal} submitLabel="Save changes" />
            <BackupCard journalId={journal.id} />
          </div>
        ) : (
          <div className="space-y-6">
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">Only the journal owner can change these settings.</p>
            <BackupCard journalId={journal.id} />
          </div>
        )}
      </div>
    </>
  );
}

export default function JournalSettingsPage({ params }: PageProps<"/journals/[journalId]/settings">) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
      <Suspense fallback={<PanelSkeleton />}>
        <Settings params={params} />
      </Suspense>
    </main>
  );
}
