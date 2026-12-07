import { ArrowRight, BadgeCheck, BookOpenCheck, FileCode2, FileUp, Languages, ListChecks, Quote, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { ButtonLink } from "@/components/ui/primitives";

const features = [
  { icon: FileUp, title: "Import in seconds", text: "Drop a Word, Markdown or text manuscript. Title, authors, abstract, sections, tables, figures and references are detected for you." },
  { icon: ListChecks, title: "Review with one click", text: "Every block is colour-coded by role. Fix a misread heading or reference instantly, then apply it to the article." },
  { icon: Quote, title: "Citations that link themselves", text: "Numeric and author–year citations are linked to the reference list automatically, in APA, AMA, IEEE or Chicago." },
  { icon: FileCode2, title: "JATS 1.3 XML", text: "Standards-based XML with CRediT roles, ORCID iDs, licences and structured references — ready for OJS and indexers." },
  { icon: BookOpenCheck, title: "Beautiful galleys", text: "Responsive HTML galleys with Google Scholar tags, and print-ready PDF from the same source." },
  { icon: ShieldCheck, title: "Quality checks", text: "ORCID and ISSN checksums, DOI syntax, uncited references, missing declarations — with a link to fix each one." },
];

export default function Home() {
  return (
    <div className="min-h-screen">
      <section className="aq-gradient relative overflow-hidden text-white">
        <div className="aq-grid pointer-events-none absolute inset-0" />
        <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
          <Logo dark />
          <nav className="flex items-center gap-2">
            <ButtonLink href="/login" variant="ghost" className="text-white/80 hover:bg-white/10 hover:text-white">
              Sign in
            </ButtonLink>
            <ButtonLink href="/register" variant="secondary">
              Get started
            </ButtonLink>
          </nav>
        </header>
        <div className="relative mx-auto max-w-6xl px-6 pt-16 pb-28 text-center sm:pt-24">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium text-aqua-100 ring-1 ring-white/15 backdrop-blur">
            <Sparkles className="size-3.5" /> Built for university journals
          </div>
          <h1 className="mx-auto max-w-4xl text-4xl font-semibold tracking-tight sm:text-6xl">
            From manuscript to <span className="bg-gradient-to-r from-aqua-300 to-indigo-300 bg-clip-text text-transparent">publication-ready</span> in minutes
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base text-slate-300 sm:text-lg">
            Aquarius turns Word manuscripts into validated JATS XML, elegant HTML galleys and print PDFs, with your whole editorial team working in one place.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/register" size="lg">
              Create your workspace <ArrowRight className="size-4" />
            </ButtonLink>
            <ButtonLink href="/login" size="lg" variant="ghost" className="text-white ring-1 ring-white/20 hover:bg-white/10 hover:text-white">
              I have an account
            </ButtonLink>
          </div>
          <div className="mx-auto mt-16 flex max-w-3xl flex-wrap justify-center gap-x-8 gap-y-3 text-sm text-slate-400">
            {["JATS 1.3", "CRediT roles", "ORCID", "Google Scholar tags", "Autosave"].map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5">
                <BadgeCheck className="size-4 text-aqua-400" /> {t}
              </span>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">Everything a production editor needs</h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-slate-500">A guided flow that replaces copy-paste, hand-written XML and lost work.</p>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80 transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="mb-4 grid size-10 place-items-center rounded-xl bg-aqua-50 text-aqua-700 ring-1 ring-aqua-100">
                <Icon className="size-5" />
              </div>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{text}</p>
            </div>
          ))}
        </div>
        <div className="mt-14 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Languages className="size-4" /> Urdu and right-to-left typesetting is next on the roadmap.
        </div>
      </section>
    </div>
  );
}
