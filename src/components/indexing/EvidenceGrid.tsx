import type { ReactNode } from "react";
import { BookCopy, CalendarRange, Fingerprint, Globe2, Quote, UsersRound } from "lucide-react";
import type { Evidence } from "@/lib/indexing/evidence";
import { FREQUENCIES, type JournalProfile } from "@/lib/indexing/types";
import { Chips, Fact, Meter, Tile, YearBars, share } from "@/components/indexing/EvidenceBits";

export function EvidenceGrid({ ev, profile, jats }: { ev: Evidence; profile: JournalProfile; jats: ReactNode }) {
  const years = Array.from({ length: 4 }, (_, i) => ev.currentYear - 3 + i);
  const target = profile.frequency ? FREQUENCIES[profile.frequency].perYear : 0;
  const n = ev.scopeCount;
  const home = profile.country || "Pakistan";
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Evidence from your articles</h2>
          <p className="text-xs text-slate-500">
            Computed live from {ev.scope === "published" ? `${n} published articles` : `${n} articles in production (none marked published yet)`} and {ev.issues.published} published issues.
          </p>
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[repeat(2,minmax(0,1fr))] xl:grid-cols-[repeat(3,minmax(0,1fr))]">
        <Tile icon={Fingerprint} title="Identifiers" tint="from-aqua-400 to-aqua-600">
          <dl className="divide-y divide-slate-100">
            <Fact label="Online ISSN" value={ev.issn.online || "Not set"} ok={ev.issn.online ? ev.issn.onlineValid : undefined} />
            <Fact label="Print ISSN" value={ev.issn.print || "Not set"} ok={ev.issn.print ? ev.issn.printValid : undefined} />
            <Fact label="DOI prefix" value={ev.doi.prefix || "Not set"} ok={!!ev.doi.prefix} />
          </dl>
          <div className="mt-3">
            <Meter label="Articles with a DOI" n={ev.doi.withDoi} d={n} />
          </div>
        </Tile>
        <Tile icon={CalendarRange} title="Publishing record" tint="from-sky-400 to-indigo-500">
          <YearBars data={years.map((y) => ({ year: y, n: ev.issues.byYear[y] ?? 0 }))} target={target || undefined} unit="Published issues per year" />
          <div className="mt-3 border-t border-slate-100 pt-3">
            <YearBars data={years.map((y) => ({ year: y, n: ev.articlesByYear[y] ?? 0 }))} unit="Articles per year" />
          </div>
        </Tile>
        <Tile icon={BookCopy} title="Article metadata" tint="from-violet-400 to-violet-600">
          <div className="space-y-3">
            <Meter label="Full abstract" n={ev.content.abstracts} d={n} />
            <Meter label="3+ keywords" n={ev.content.keywords} d={n} />
            <Meter label="English abstract" n={ev.content.englishAbstract} d={n} />
            <Meter label="Conflict and funding statements" n={ev.content.declarations} d={n} />
            <Meter label="CRediT roles for every author" n={ev.content.credit} d={n} />
          </div>
        </Tile>
        <Tile icon={Globe2} title="Author diversity" tint="from-emerald-400 to-teal-600">
          <div className="space-y-3">
            <Meter label={`Authors based outside ${home}`} n={ev.authors.foreign} d={ev.authors.known} />
            <Meter label="Papers with an in-house author" n={ev.perIssue.inHouseArticles} d={n} />
            <Meter label="Authors with a valid ORCID iD" n={ev.authors.orcid} d={ev.authors.total} />
          </div>
          <p className="mt-4 mb-1.5 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">Countries</p>
          <Chips items={ev.authors.countries} empty="Add countries to author affiliations." />
          <p className="mt-3 mb-1.5 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">Top institutions</p>
          <Chips items={ev.authors.institutions} empty="No affiliations yet." />
        </Tile>
        <Tile icon={UsersRound} title="Editorial board" tint="from-amber-400 to-rose-500">
          <dl className="divide-y divide-slate-100">
            <Fact label="Members" value={ev.board.total} ok={ev.board.total >= 5} />
            <Fact label={`Based outside ${home}`} value={`${share(ev.board.foreign, ev.board.total)}%`} />
            <Fact label="With ORCID iD" value={`${ev.board.withOrcid}/${ev.board.total}`} />
          </dl>
          <p className="mt-3 mb-1.5 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">Countries</p>
          <Chips items={ev.board.countries} empty="Add the board in the journal profile." />
        </Tile>
        <Tile icon={Quote} title="References and XML" tint="from-slate-500 to-slate-700">
          <div className="space-y-3">
            <Meter label="Articles with references" n={ev.references.articlesWithRefs} d={n} />
            <Meter label="References with a DOI" n={ev.references.withDoi} d={ev.references.total} />
            <Meter label="References in Roman script" n={ev.references.roman} d={ev.references.total} />
          </div>
          <div className="mt-3 border-t border-slate-100 pt-3">{jats}</div>
        </Tile>
      </div>
    </section>
  );
}
