import type { Metadata } from "next";
import { Suspense } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { getJournal } from "@/lib/dal";
import { readIntegration, toIntegrationView } from "@/lib/export/ojs-settings";
import { PanelSkeleton } from "@/components/ui/primitives";
import { OjsSettingsForm } from "@/components/publish/OjsSettingsForm";
import { CrossrefSettingsForm } from "@/components/publish/CrossrefSettingsForm";
import { OjsCapabilities } from "@/components/publish/OjsCapabilities";

export const metadata: Metadata = { title: "Integrations" };

async function Integrations({ params }: { params: PageProps<"/journals/[journalId]/integrations">["params"] }) {
  const { journalId } = await params;
  const { user, journal } = await getJournal(journalId);
  const owner = journal.role === "owner";
  const view = owner ? toIntegrationView(await readIntegration(journal.id)) : null;
  return (
    <>
      <section className="aq-hero relative overflow-hidden rounded-3xl text-white shadow-xl shadow-navy-900/10">
        <div className="aq-waves pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-aqua-400/20 blur-3xl" />
        <div className="relative p-6 sm:p-8">
          <p className="text-xs font-semibold tracking-[0.14em] text-aqua-200/90 uppercase">Publish &amp; register</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Integrations</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Connect {journal.name} to its OJS site and to Crossref. Everything uses your own free accounts; nothing is sent anywhere until an editor clicks Send or Deposit.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs text-white/90 ring-1 ring-white/15">
            <ShieldCheck className="size-3.5" /> Tokens and passwords are encrypted (AES-256-GCM) and never shown again.
          </p>
        </div>
      </section>
      {view ? (
        <div className="mt-6 grid gap-6 xl:grid-cols-2 xl:items-start [&>*]:min-w-0">
          <OjsSettingsForm journalId={journal.id} view={view.ojs} updatedAt={view.updatedAt} />
          <CrossrefSettingsForm journalId={journal.id} view={view.crossref} updatedAt={view.updatedAt} defaults={{ name: journal.publisher || journal.name, email: user.email }} />
          <div className="xl:col-span-2">
            <OjsCapabilities />
          </div>
        </div>
      ) : (
        <p className="mt-6 flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
          <Lock className="size-4" /> Only the managing editor can change integrations. Download packages and deposit from each article’s Export step.
        </p>
      )}
    </>
  );
}

export default function IntegrationsPage({ params }: PageProps<"/journals/[journalId]/integrations">) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <Suspense fallback={<PanelSkeleton />}>
        <Integrations params={params} />
      </Suspense>
    </main>
  );
}
