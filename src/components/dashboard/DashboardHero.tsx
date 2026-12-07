import Link from "next/link";
import { ArrowRight, BookMarked, CheckCircle2, Clock3, PenLine, Plus, Rocket } from "lucide-react";
import type { ArticleSummary } from "@/lib/dal";
import { ButtonLink } from "@/components/ui/primitives";
import { Greeting, Today } from "@/components/dashboard/Greeting";
import { getInstitution } from "@/lib/institution";
import { InstitutionMark } from "@/components/ui/InstitutionBrand";

export function DashboardHero({ name, journals, articles }: { name: string; journals: number; articles: ArticleSummary[] }) {
  const count = (s: ArticleSummary["status"]) => articles.filter((a) => a.status === s).length;
  const last = articles[0];
  const institution = getInstitution();
  const stats = [
    { label: "Journals", value: journals, icon: BookMarked, tint: "from-aqua-400/30 to-aqua-400/5" },
    { label: "In production", value: count("production") + count("copyediting") + count("layout") + count("draft"), icon: PenLine, tint: "from-sky-400/30 to-sky-400/5" },
    { label: "Ready to publish", value: count("ready"), icon: Rocket, tint: "from-violet-400/30 to-violet-400/5" },
    { label: "Published", value: count("published"), icon: CheckCircle2, tint: "from-emerald-400/30 to-emerald-400/5" },
  ];
  return (
    <section className="aq-hero relative overflow-hidden rounded-3xl text-white shadow-xl shadow-navy-900/10">
      <div className="aq-waves pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-aqua-400/20 blur-3xl" />
      <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:p-10">
        <div className="min-w-0">
          {institution && (
            <div className="mb-4 inline-flex max-w-full items-center gap-2.5 rounded-full bg-white/10 py-1 pl-1 pr-3.5 ring-1 ring-white/15 backdrop-blur">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white">
                <InstitutionMark institution={institution} className="h-6" />
              </span>
              <span className="truncate text-xs font-medium text-white/90 sm:text-[13px]">{institution.name}, {institution.city}</span>
            </div>
          )}
          <p className="text-xs font-medium tracking-wide text-aqua-200/80" suppressHydrationWarning>
            <Today />
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-4xl">
            <Greeting name={name.split(" ")[0]} />
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-300 sm:text-base">
            {articles.length
              ? `${articles.length} article${articles.length === 1 ? "" : "s"} across ${journals} journal${journals === 1 ? "" : "s"}. Pick up where you left off.`
              : "Set up a journal, drop in a manuscript, and Aquarius builds the publication files."}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {last ? (
              <ButtonLink href={`/articles/${last.id}/details`} className="max-w-full">
                <Clock3 className="size-4 shrink-0" /> <span className="truncate">Continue “{(last.title || "Untitled").slice(0, 28)}{last.title.length > 28 ? "…" : ""}”</span>
              </ButtonLink>
            ) : null}
            <ButtonLink href="/journals/new" variant="ghost" className="text-white ring-1 ring-white/25 hover:bg-white/10 hover:text-white">
              <Plus className="size-4" /> New journal
            </ButtonLink>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-[520px]">
          {stats.map(({ label, value, icon: Icon, tint }) => (
            <div key={label} className={`rounded-2xl bg-gradient-to-b ${tint} p-4 ring-1 ring-white/10 backdrop-blur`}>
              <Icon className="size-4 text-white/70" />
              <div className="mt-3 text-3xl font-semibold tabular-nums">{value}</div>
              <div className="mt-0.5 text-xs text-slate-300">{label}</div>
            </div>
          ))}
        </div>
      </div>
      {last && (
        <Link href={`/articles/${last.id}/details`} className="relative flex items-center justify-between gap-3 border-t border-white/10 bg-white/5 px-6 py-3 text-xs text-slate-300 hover:bg-white/10 sm:px-10">
          <span className="truncate">Last edited: {last.title || "Untitled article"}</span>
          <span className="inline-flex shrink-0 items-center gap-1 font-medium text-aqua-200">
            {last.progress}% ready <ArrowRight className="size-3.5" />
          </span>
        </Link>
      )}
    </section>
  );
}
