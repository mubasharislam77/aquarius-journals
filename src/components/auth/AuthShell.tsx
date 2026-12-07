import Link from "next/link";
import type { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { getInstitution } from "@/lib/institution";
import { InstitutionMark, InstitutionSeal } from "@/components/ui/InstitutionBrand";

const points = ["Import Word, PDF, Markdown or text", "Equations, footnotes and figures kept", "JATS 1.3 XML validated against the schema", "HTML, PDF, Word and OJS-ready ZIP galleys", "Issues with automatic pagination"];

export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  const institution = getInstitution();
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="aq-gradient relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col">
        <div className="aq-grid pointer-events-none absolute inset-0" />
        {institution && (
          <>
            <div className="pointer-events-none absolute top-1/2 -right-[30%] size-[110%] -translate-y-1/2 rounded-full bg-[#2992d0]/10 blur-3xl" />
            <InstitutionSeal
              institution={institution}
              onDark
              className="pointer-events-none absolute top-1/2 -right-[34%] w-[105%] max-w-none -translate-y-1/2 opacity-[0.09] [mask-image:radial-gradient(circle_at_center,black_55%,transparent_75%)] motion-safe:animate-[spin_240s_linear_infinite]"
            />
          </>
        )}
        <Link href="/" className="relative">
          <Logo dark />
        </Link>
        {institution && (
          <div className="relative mt-14 flex items-center gap-5">
            <InstitutionSeal institution={institution} onDark className="w-28 drop-shadow-[0_10px_30px_rgba(41,146,208,0.35)] xl:w-32" />
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-aqua-300">Journal production</div>
              <div className="mt-1 text-lg font-semibold leading-snug">{institution.name}</div>
              <div className="text-sm text-slate-400">{institution.city}</div>
            </div>
          </div>
        )}
        <div className="relative mt-auto max-w-md">
          <p className="text-3xl font-semibold leading-tight tracking-tight">Publishing-quality articles, without the busywork.</p>
          <ul className="mt-8 space-y-3 text-[15px] text-slate-300">
            {points.map((p) => (
              <li key={p} className="flex items-center gap-3">
                <CheckCircle2 className="size-5 text-aqua-400" /> {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-16 text-xs text-slate-500">© {2026} Aquarius{institution ? ` · Prepared for ${institution.name}` : ""}</p>
      </aside>
      <main className="flex items-center justify-center px-6 py-12">
        <div className="aq-fade-up w-full max-w-sm">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <Link href="/">
              <Logo />
            </Link>
            {institution && (
              <>
                <span className="h-7 w-px bg-slate-200" aria-hidden />
                <InstitutionMark institution={institution} />
                <span className="text-xs leading-tight text-slate-500">
                  <span className="block font-semibold text-slate-700">{institution.shortName}</span>
                  {institution.city}
                </span>
              </>
            )}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-8 text-center text-sm text-slate-500">{footer}</div>
        </div>
      </main>
    </div>
  );
}
