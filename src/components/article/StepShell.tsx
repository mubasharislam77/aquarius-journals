import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { neighbours, STEPS, type StepSlug } from "@/components/article/steps";

export function StepShell({
  articleId,
  step,
  description,
  actions,
  children,
  wide = false,
}: {
  articleId: string;
  step: StepSlug;
  description: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  const meta = STEPS.find((s) => s.slug === step)!;
  const { prev, next } = neighbours(step);
  const index = STEPS.indexOf(meta) + 1;
  return (
    <div className={`aq-fade-up mx-auto ${wide ? "max-w-6xl" : "max-w-4xl"}`}>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-4">
          <span className="hidden size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-aqua-400 to-indigo-500 text-white shadow-lg shadow-aqua-500/20 sm:grid">
            <meta.icon className="size-5" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-aqua-700">
              {meta.group} · Step {index} of {STEPS.length}
            </div>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{meta.label}</h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>
            <div className="mt-3 flex gap-1" aria-hidden>
              {STEPS.map((s, i) => (
                <span key={s.slug} className={`h-1 w-5 rounded-full sm:w-7 ${i < index ? "bg-aqua-500" : "bg-slate-200"}`} />
              ))}
            </div>
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
      <div className="mt-10 flex items-center justify-between gap-3 border-t border-slate-200 pt-6">
        {prev ? (
          <Link href={`/articles/${articleId}/${prev.slug}`} className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900">
            <ArrowLeft className="size-4 shrink-0" /> <span className="hidden sm:inline">{prev.label}</span>
            <span className="sm:hidden">{prev.short}</span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link
            href={`/articles/${articleId}/${next.slug}`}
            className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-navy-800"
          >
            <span className="hidden sm:inline">{next.label}</span>
            <span className="sm:hidden">{next.short}</span> <ArrowRight className="size-4 shrink-0" />
          </Link>
        )}
      </div>
    </div>
  );
}
