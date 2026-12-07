import type { Metadata } from "next";
import { createJournal } from "@/app/actions/journals";
import { JournalForm } from "@/components/app/JournalForm";
import { getInstitution } from "@/lib/institution";
import { PageHeader } from "@/components/ui/primitives";
import { NewJournalAside } from "@/components/journal/NewJournalAside";

export const metadata: Metadata = { title: "New journal" };

export default function NewJournalPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader eyebrow="New journal" title="Set up a journal" description="Every article in this journal inherits these details. You can change them later." />
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <JournalForm action={createJournal} submitLabel="Create journal" defaultPublisher={getInstitution()?.name ?? ""} />
        </div>
        <NewJournalAside />
      </div>
    </main>
  );
}
