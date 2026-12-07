"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useParams, usePathname } from "next/navigation";
import clsx from "clsx";
import { Check } from "lucide-react";
import { STEPS } from "@/components/article/steps";
import { ProgressRing } from "@/components/ui/ProgressRing";

export function StepNav({ done = {}, progress = 0 }: { done?: Record<string, boolean>; progress?: number }) {
  const { articleId } = useParams<{ articleId: string }>();
  const pathname = usePathname();
  const active = pathname.split("/")[3] ?? "details";
  const activeIndex = STEPS.findIndex((s) => s.slug === active);
  const strip = useRef<HTMLElement>(null);
  useEffect(() => {
    strip.current?.querySelector<HTMLElement>("[data-active]")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [active]);
  return (
    <>
      <nav className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 overflow-y-auto border-r border-slate-200/70 bg-white/60 px-3 py-5 lg:block">
        <div className="aq-keep mx-1 mb-5 flex items-center gap-3 rounded-2xl bg-gradient-to-br from-navy-900 to-navy-700 p-3.5 text-white shadow-sm">
          <ProgressRing value={progress} size={44} stroke={4} tone="#22d3ee" />
          <div className="min-w-0">
            <div className="text-[13px] font-semibold">Production readiness</div>
            <div className="text-[11px] text-slate-300">{Object.values(done).filter(Boolean).length} of 7 steps complete</div>
          </div>
        </div>
        {STEPS.map((step, i) => {
          const showGroup = i === 0 || STEPS[i - 1].group !== step.group;
          const Icon = step.icon;
          const isActive = step.slug === active;
          return (
            <div key={step.slug}>
              {showGroup && <div className={clsx("mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400", i > 0 && "mt-6")}>{step.group}</div>}
              <Link
                href={`/articles/${articleId}/${step.slug}`}
                className={clsx(
                  "group relative mb-0.5 flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium transition",
                  isActive ? "bg-aqua-50 text-aqua-900" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                )}
              >
                {isActive && <span className="absolute top-1.5 bottom-1.5 left-0 w-1 rounded-full bg-aqua-600" />}
                <span
                  className={clsx(
                    "grid size-7 place-items-center rounded-lg ring-1 transition",
                    isActive ? "bg-aqua-600 text-white ring-aqua-600" : done[step.slug] ? "bg-emerald-50 text-emerald-600 ring-emerald-200" : i < activeIndex ? "bg-white text-aqua-700 ring-aqua-200" : "bg-white text-slate-400 ring-slate-200 group-hover:text-slate-600",
                  )}
                >
                  {done[step.slug] && !isActive ? <Check className="size-3.5" /> : <Icon className="size-3.5" />}
                </span>
                <span className="flex-1">{step.label}</span>
                {done[step.slug] && <span className="size-1.5 rounded-full bg-emerald-500" title="Complete" />}
              </Link>
            </div>
          );
        })}
      </nav>
      <nav ref={strip} className="sticky top-16 z-20 flex gap-1 overflow-x-auto overscroll-x-contain border-b [scrollbar-width:none] border-slate-200/70 bg-white/90 px-3 py-2 backdrop-blur lg:hidden">
        {STEPS.map((step, i) => (
          <Link
            key={step.slug}
            data-active={step.slug === active ? "" : undefined}
            href={`/articles/${articleId}/${step.slug}`}
            className={clsx("shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-medium", step.slug === active ? "bg-aqua-600 text-white" : "text-slate-600 hover:bg-slate-100")}
          >
            {done[step.slug] && step.slug !== active ? <Check className="mr-1 inline size-3 text-emerald-600" /> : <span className="mr-1 text-[11px] opacity-60">{i + 1}</span>}
            {step.short}
          </Link>
        ))}
      </nav>
    </>
  );
}
