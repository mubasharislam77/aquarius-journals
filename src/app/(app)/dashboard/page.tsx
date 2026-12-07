import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, FileCode2, FileUp, Library, ListChecks, Plus, Sparkles } from "lucide-react";
import { dashboardData } from "@/lib/dal";
import { ButtonLink, Skeleton } from "@/components/ui/primitives";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { StatusBadge, relativeTime } from "@/components/ui/status";
import { DashboardHero } from "@/components/dashboard/DashboardHero";
import { Pipeline } from "@/components/dashboard/Pipeline";
import { JournalCard } from "@/components/dashboard/JournalCard";
import { GettingStarted } from "@/components/dashboard/GettingStarted";
import { PortfolioReadiness } from "@/components/indexing/PortfolioReadiness";

export const metadata: Metadata = { title: "Dashboard" };

function SectionTitle({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {hint && <p className="text-xs text-slate-500">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

function Welcome() {
  const steps = [
    { icon: Library, title: "Create a journal", text: "Name, ISSN, DOI prefix, citation style and licence. Every article inherits them." },
    { icon: FileUp, title: "Drop in a manuscript", text: "Word, PDF, Markdown or text. Aquarius finds the title, authors, sections, equations and references." },
    { icon: ListChecks, title: "Review and check", text: "Fix anything misread with one key, then run 30+ quality checks with a link to each fix." },
    { icon: FileCode2, title: "Export", text: "Validated JATS XML, a beautiful HTML galley and a print-ready PDF." },
  ];
  return (
    <div className="aq-dots rounded-3xl bg-white p-6 ring-1 ring-slate-200/80 sm:p-10">
      <div className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-aqua-50 px-3 py-1 text-xs font-medium text-aqua-800 ring-1 ring-aqua-100">
          <Sparkles className="size-3.5" /> Four steps to your first galley
        </span>
        <h2 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">Let’s set up your first journal</h2>
        <p className="mt-2 text-sm text-slate-500">It takes about a minute. You can change everything later.</p>
      </div>
      <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="relative rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80">
            <span className="absolute top-4 right-4 text-xs font-semibold text-slate-300">0{i + 1}</span>
            <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-aqua-400 to-indigo-500 text-white shadow-sm">
              <Icon className="size-5" />
            </span>
            <h3 className="mt-4 text-sm font-semibold text-slate-900">{title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">{text}</p>
          </li>
        ))}
      </ol>
      <div className="mt-8 text-center">
        <ButtonLink href="/journals/new" size="lg">
          <Plus className="size-4" /> Create a journal
        </ButtonLink>
      </div>
    </div>
  );
}

async function Dashboard() {
  const { user, journals, articles } = await dashboardData();
  const lookup = new Map(journals.map((j) => [j.id, { name: j.name, accent: j.accent }]));
  const tasks = [
    { label: "Create a journal", hint: "Name, publisher and citation style", href: "/journals/new", done: journals.length > 0 },
    { label: "Add the ISSN and DOI prefix", hint: "Used in XML, galleys and checks", href: journals[0] ? `/journals/${journals[0].id}/settings` : "/journals/new", done: journals.some((j) => (j.issnOnline || j.issnPrint) && j.doiPrefix) },
    { label: "Import a manuscript", hint: "Word, PDF, Markdown or text", href: journals[0] ? `/journals/${journals[0].id}` : "/journals/new", done: articles.some((a) => a.done.import) },
    { label: "Finish an article", hint: "Every step complete", href: articles[0] ? `/articles/${articles[0].id}/checks` : "/journals/new", done: articles.some((a) => a.progress === 100) },
  ];
  return (
    <>
      <DashboardHero name={user.name} journals={journals.length} articles={articles} />
      {!journals.length ? (
        <div className="mt-8">
          <Welcome />
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-10">
            <section>
              <SectionTitle title="Production pipeline" hint="Every article, by stage. The bar shows how many steps are complete." />
              <Pipeline articles={articles} journals={lookup} />
            </section>
            <section>
              <SectionTitle
                title="Your journals"
                hint={`${journals.length} journal${journals.length === 1 ? "" : "s"}`}
                action={
                  <Link href="/journals/new" className="inline-flex items-center gap-1 text-sm font-medium text-aqua-700 hover:text-aqua-900">
                    <Plus className="size-4" /> New journal
                  </Link>
                }
              />
              <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                {journals.map((j) => (
                  <JournalCard key={j.id} journal={j} articles={articles.filter((a) => a.journalId === j.id)} />
                ))}
              </div>
            </section>
            <Suspense fallback={<Skeleton className="h-48 w-full rounded-2xl" />}>
              <PortfolioReadiness journals={journals} />
            </Suspense>
          </div>
          <aside className="min-w-0 space-y-6">
            <GettingStarted tasks={tasks} />
            <section className="rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/80">
              <div className="flex items-center justify-between px-5 pt-5 pb-3">
                <h3 className="text-sm font-semibold text-slate-900">Recently edited</h3>
                <span className="text-xs text-slate-400">{articles.length} total</span>
              </div>
              {articles.length ? (
                <ul className="divide-y divide-slate-100 pb-2">
                  {articles.slice(0, 7).map((a) => (
                    <li key={a.id}>
                      <Link href={`/articles/${a.id}/details`} className="group flex items-center gap-3 px-5 py-3 transition hover:bg-slate-50">
                        <ProgressRing value={a.progress} size={38} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium text-slate-800 group-hover:text-aqua-800">{a.title || "Untitled article"}</span>
                          <span className="block truncate text-[11px] text-slate-400">
                            {lookup.get(a.journalId)?.name} · {relativeTime(a.updatedAt)}
                          </span>
                        </span>
                        <StatusBadge status={a.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 pb-6 text-sm text-slate-500">Articles you work on appear here.</p>
              )}
            </section>
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-500 to-aqua-600 p-5 text-white shadow-sm">
              <div className="aq-waves pointer-events-none absolute inset-0" />
              <h3 className="relative text-sm font-semibold">Tip: the review keyboard</h3>
              <p className="relative mt-1.5 text-xs leading-relaxed text-white/80">
                In Review structure, select blocks and press <b>T</b> for title, <b>H</b> or <b>1–3</b> for headings, <b>R</b> for references and <b>X</b> to ignore. Shift-click selects a range.
              </p>
              {articles[0] && (
                <Link href={`/articles/${articles[0].id}/review`} className="relative mt-3 inline-flex items-center gap-1 text-xs font-semibold text-white hover:underline">
                  Try it <ArrowRight className="size-3.5" />
                </Link>
              )}
            </section>
          </aside>
        </div>
      )}
    </>
  );
}

export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">
      <Suspense
        fallback={
          <div className="space-y-8">
            <Skeleton className="h-64 rounded-3xl" />
            <div className="grid grid-cols-4 gap-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-48" />)}</div>
          </div>
        }
      >
        <Dashboard />
      </Suspense>
    </main>
  );
}
