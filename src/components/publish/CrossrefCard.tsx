"use client";

import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, Download, Loader2, Send } from "lucide-react";
import type { Problem, ScopeSummary } from "@/lib/export/ojs-types";
import { Button, Card, Field, buttonClass, inputClass } from "@/components/ui/primitives";
import { ProblemList } from "@/components/publish/ProblemList";
import { Pill } from "@/components/publish/StatusChip";

const validUrl = (v: string) => /^https?:\/\/[^\s/]+\.[^\s]+$/.test(v.trim());

type Props = { s: ScopeSummary; busy: boolean; error: string; onDeposit: (urls: Record<string, string>) => void };

export function CrossrefCard({ s, busy, error, onDeposit }: Props) {
  const [url, setUrl] = useState(s.resourceUrls[0] ?? "");
  const override = s.scope === "article" && url.trim() !== (s.resourceUrls[0] ?? "");
  const typed: Problem[] = override && !validUrl(url) ? [{ severity: "error", message: url.trim() ? "Type a full web address starting with https://" : "There is no landing page URL.", code: "landing" }] : [];
  const problems = [...s.crossrefProblems.filter((p) => !(override && p.code === "landing")), ...typed];
  const errors = problems.filter((p) => p.severity === "error");
  const href = `/api/integrations/crossref/${s.scope}/${s.id}${override ? `?url=${encodeURIComponent(url.trim())}` : ""}`;
  const blocked = !s.configured.crossref || errors.length > 0 || !s.canPublish;
  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-start gap-4 p-5">
        <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-amber-500 to-rose-500 text-white shadow-sm">
          <BadgeCheck className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-slate-900">Register DOI{s.articleCount === 1 ? "" : "s"} with Crossref</h3>
          <p className="mt-0.5 text-sm text-slate-500">Schema 5.3.1 deposit with authors, ORCID, abstract, license and references.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {s.configured.crossref ? <Pill tone="green">Credentials saved</Pill> : <Pill tone="slate">No credentials</Pill>}
            {s.configured.crossref && (s.testMode ? <Pill tone="amber">Test system</Pill> : <Pill tone="violet">Live</Pill>)}
            <Pill tone="slate">
              {s.dois.length} DOI{s.dois.length === 1 ? "" : "s"}
            </Pill>
          </div>
        </div>
      </div>
      <div className="flex-1 space-y-4 px-5 pb-5">
        {s.dois.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {s.dois.slice(0, 6).map((d) => (
              <code key={d} className="max-w-full truncate rounded-lg bg-slate-100 px-2 py-1 text-xs text-slate-700">
                {d}
              </code>
            ))}
            {s.dois.length > 6 && <span className="px-1 py-1 text-xs text-slate-500">+{s.dois.length - 6} more</span>}
          </div>
        )}
        {s.scope === "article" && (
          <Field label="Landing page URL" hint={s.resourceUrls[0] ? "From your OJS settings" : "Where the DOI resolves"}>
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://journals.example.edu/index.php/path/article/view/…" className={inputClass} inputMode="url" />
          </Field>
        )}
        <ProblemList problems={problems} okText="Ready to deposit. All required metadata is present." />
        {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-[13px] font-medium text-rose-700 ring-1 ring-rose-200">{error}</p>}
        {!s.configured.crossref && s.canManage && (
          <p className="text-xs text-slate-500">
            To deposit from here, add your Crossref credentials in{" "}
            <Link href={`/journals/${s.journalId}/integrations`} className="font-medium text-aqua-700 hover:underline">
              Integrations
            </Link>
            . You can still download the XML and upload it through Crossref’s own deposit form.
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/60 p-4">
        {s.canExport && (
          <a href={errors.length ? undefined : href} download aria-disabled={errors.length > 0} className={buttonClass("secondary", "md", errors.length ? "pointer-events-none flex-1 opacity-50" : "flex-1")}>
            <Download className="size-4" /> Deposit XML
          </a>
        )}
        <Button className="flex-1" disabled={blocked || busy} onClick={() => onDeposit(s.scope === "article" && url.trim() ? { [s.id]: url.trim() } : {})} title={blocked ? "Fix the errors and add credentials first" : undefined}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} {s.testMode ? "Test deposit" : "Deposit to Crossref"}
        </Button>
      </div>
    </Card>
  );
}
