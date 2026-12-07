import Link from "next/link";
import { ChevronRight, Globe } from "lucide-react";
import { CITATION_STYLES, type JournalDTO } from "@/lib/types";
import type { ArticleSummary } from "@/lib/dal";
import { monogram } from "@/components/dashboard/JournalCard";
import { NewArticleButton } from "@/components/app/NewArticleButton";
import { can } from "@/lib/permissions";
import { JournalTabs } from "@/components/journal/JournalTabs";

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/85 ring-1 ring-white/15">{children}</span>;
}

export function JournalHeader({ journal, articles }: { journal: JournalDTO; articles: ArticleSummary[] }) {
  const total = articles.length;
  const avg = total ? Math.round(articles.reduce((n, a) => n + a.progress, 0) / total) : 0;
  const words = articles.reduce((n, a) => n + a.words, 0);
  const stats = [
    ["Articles", total.toLocaleString()],
    ["Average readiness", `${avg}%`],
    ["Ready to publish", String(articles.filter((a) => a.status === "ready").length)],
    ["Published", String(articles.filter((a) => a.status === "published").length)],
    ["Words in production", words > 9999 ? `${Math.round(words / 1000)}k` : words.toLocaleString()],
  ];
  return (
    <div className="border-b border-slate-200/70 bg-white">
      <div className="aq-keep relative overflow-hidden" style={{ background: `linear-gradient(120deg, ${journal.accent} 0%, #0a1730 70%)` }}>
        <div className="aq-waves pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute -right-20 -bottom-24 size-72 rounded-full bg-white/10 blur-3xl" />
        <div className="relative mx-auto max-w-[1440px] px-4 pt-5 pb-6 sm:px-6 sm:pt-6 sm:pb-8">
          <nav className="flex items-center gap-1 text-xs text-white/60">
            <Link href="/dashboard" className="hover:text-white">
              Dashboard
            </Link>
            <ChevronRight className="size-3" />
            <span className="truncate text-white/80">{journal.abbreviation || journal.name}</span>
          </nav>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-5">
            <div className="flex min-w-0 items-center gap-4">
              {journal.hasLogo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/journals/${journal.id}/logo?v=${journal.logoVersion}`} alt="" className="size-16 shrink-0 rounded-2xl bg-white object-contain p-2 shadow-lg sm:size-20" />
              ) : (
                <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-white/15 text-xl font-bold tracking-wide text-white ring-1 ring-white/25 backdrop-blur sm:size-20 sm:text-2xl">{monogram(journal)}</span>
              )}
              <div className="min-w-0">
                <h1 className="text-xl font-semibold tracking-tight text-white sm:text-3xl">{journal.name}</h1>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {journal.publisher && <Chip>{journal.publisher}</Chip>}
                  {journal.issnOnline && <Chip>eISSN {journal.issnOnline}</Chip>}
                  {journal.issnPrint && <Chip>pISSN {journal.issnPrint}</Chip>}
                  {journal.doiPrefix && <Chip>DOI {journal.doiPrefix}</Chip>}
                  <Chip>{CITATION_STYLES[journal.citationStyle]}</Chip>
                  {journal.homepage && (
                    <a href={journal.homepage} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/85 ring-1 ring-white/15 hover:bg-white/20">
                      <Globe className="size-3" /> Website
                    </a>
                  )}
                </div>
              </div>
            </div>
            {can(journal.role, "article.create") && <NewArticleButton journalId={journal.id} />}
          </div>
          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {stats.map(([label, value], i) => (
              <div key={label} className={`${i === 4 ? "hidden sm:block " : ""}rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/10 backdrop-blur`}>
                <dt className="text-[11px] text-white/60">{label}</dt>
                <dd className="mt-0.5 text-xl font-semibold tabular-nums text-white">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="mx-auto max-w-[1440px] px-2 sm:px-4">
        <JournalTabs journalId={journal.id} />
      </div>
    </div>
  );
}
