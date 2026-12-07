import { CheckCircle2, FileCode2, Layers, Palette, ShieldCheck } from "lucide-react";

const ITEMS = [
  { icon: FileCode2, title: "Consistent metadata", text: "Title, ISSN, publisher and DOI prefix go into every article's JATS XML and galley." },
  { icon: Palette, title: "Your look", text: "One accent colour and template for all galleys, plus your logo in the header." },
  { icon: Layers, title: "Issues and pagination", text: "Group articles into issues; pages are worked out for you." },
  { icon: ShieldCheck, title: "Checked before export", text: "Missing ISSNs, DOIs and declarations are flagged on each article." },
];

export function NewJournalAside() {
  return (
    <aside className="hidden lg:block">
      <div className="aq-hero aq-keep sticky top-24 overflow-hidden rounded-3xl p-6 text-white">
        <div className="aq-waves absolute inset-0 opacity-50" />
        <div className="relative">
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-aqua-300">What you get</div>
          <div className="mt-2 text-lg font-semibold leading-snug">Set it once. Every article follows.</div>
          <ul className="mt-5 grid gap-4">
            {ITEMS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15">
                  <Icon className="size-4 text-aqua-200" />
                </span>
                <span>
                  <span className="block text-sm font-medium">{title}</span>
                  <span className="block text-[13px] leading-relaxed text-slate-300">{text}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex items-center gap-2 rounded-2xl bg-white/5 px-3 py-2.5 text-[13px] text-slate-300 ring-1 ring-white/10">
            <CheckCircle2 className="size-4 shrink-0 text-emerald-300" /> Have an ISSN? Look it up to fill most fields.
          </div>
        </div>
      </div>
    </aside>
  );
}
