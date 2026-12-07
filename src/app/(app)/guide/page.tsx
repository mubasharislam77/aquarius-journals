import type { Metadata } from "next";
import { LifeBuoy } from "lucide-react";
import { GuideBrowser } from "@/components/guide/GuideBrowser";

export const metadata: Metadata = { title: "Guide" };

export default function GuidePage() {
  return (
    <main className="mx-auto max-w-[1200px] px-4 pb-16 pt-6 sm:px-6">
      <div className="aq-hero relative overflow-hidden rounded-3xl px-6 py-8 text-white sm:px-10 sm:py-10">
        <div className="aq-waves absolute inset-0 opacity-60" />
        <div className="relative flex items-start gap-4">
          <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/20">
            <LifeBuoy className="size-6" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Aquarius guide</h1>
            <p className="mt-1 max-w-2xl text-sm text-white/75 sm:text-base">From a Word or PDF manuscript to validated JATS, galleys and a published issue — everything in one place.</p>
          </div>
        </div>
      </div>
      <div className="mt-8">
        <GuideBrowser />
      </div>
    </main>
  );
}
