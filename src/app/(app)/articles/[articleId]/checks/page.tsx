import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import { getArticleBundle } from "@/lib/dal";
import { runChecks, summarize, type Check } from "@/lib/checks/run";
import { Card, PanelSkeleton } from "@/components/ui/primitives";
import { StepShell } from "@/components/article/StepShell";

export const metadata: Metadata = { title: "Quality checks" };

function ScoreRing({ score }: { score: number }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const color = score >= 85 ? "#059669" : score >= 60 ? "#d97706" : "#e11d48";
  return (
    <div className="relative size-28">
      <svg viewBox="0 0 100 100" className="size-28 -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#e2e8f0" strokeWidth="9" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="text-2xl font-semibold tabular-nums text-slate-900">{score}</div>
          <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Score</div>
        </div>
      </div>
    </div>
  );
}

const ICON = {
  error: <XCircle className="size-4 text-rose-500" />,
  warning: <AlertTriangle className="size-4 text-amber-500" />,
  pass: <CheckCircle2 className="size-4 text-emerald-500" />,
};

function fixHref(articleId: string, journalId: string, check: Check) {
  if (check.step === "journal") return `/journals/${journalId}/settings`;
  return `/articles/${articleId}/${check.step}`;
}

async function Content({ params }: { params: PageProps<"/articles/[articleId]/checks">["params"] }) {
  const { articleId } = await params;
  const { bundle } = await getArticleBundle(articleId);
  const { article, journal } = bundle;
  const checks = await runChecks(bundle);
  const { errors, warnings, passed, score } = summarize(checks);
  const order = { error: 0, warning: 1, pass: 2 };
  const areas = [...new Set(checks.map((c) => c.area))];
  return (
    <StepShell articleId={article.id} step="checks" description="Everything Aquarius checks before you publish. Each problem links to the screen where you fix it.">
      <Card className="flex flex-col items-center gap-6 p-5 sm:flex-row sm:gap-8 sm:p-6">
        <ScoreRing score={score} />
        <div className="grid w-full flex-1 grid-cols-3 gap-3 text-center sm:gap-4 sm:text-left">
          {[
            ["Errors", errors, "text-rose-600", "Must fix before publishing"],
            ["Warnings", warnings, "text-amber-600", "Recommended"],
            ["Passed", passed, "text-emerald-600", "Looking good"],
          ].map(([label, n, cls, note]) => (
            <div key={label as string}>
              <div className={`text-2xl font-semibold tabular-nums sm:text-3xl ${cls}`}>{n}</div>
              <div className="text-sm font-medium text-slate-800">{label}</div>
              <div className="hidden text-xs text-slate-400 sm:block">{note}</div>
            </div>
          ))}
        </div>
      </Card>
      <div className="mt-6 space-y-5">
        {areas.map((area) => {
          const items = checks.filter((c) => c.area === area).sort((a, b) => order[a.severity] - order[b.severity]);
          return (
            <section key={area}>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">{area}</h3>
              <Card className="divide-y divide-slate-100">
                {items.map((c) => (
                  <div key={c.id} className="flex items-start gap-3 px-4 py-3 sm:items-center">
                    <span className="mt-0.5 shrink-0 sm:mt-0">{ICON[c.severity]}</span>
                    <span className={`flex-1 text-sm ${c.severity === "pass" ? "text-slate-500" : "text-slate-800"}`}>{c.message}</span>
                    {c.severity !== "pass" && (
                      <Link href={fixHref(article.id, journal.id, c)} className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-aqua-700 ring-1 ring-aqua-200 hover:bg-aqua-50">
                        Fix <ArrowRight className="size-3" />
                      </Link>
                    )}
                  </div>
                ))}
              </Card>
            </section>
          );
        })}
      </div>
    </StepShell>
  );
}

export default function ChecksPage({ params }: PageProps<"/articles/[articleId]/checks">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
