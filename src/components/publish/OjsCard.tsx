"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Info, Loader2, Server, UploadCloud } from "lucide-react";
import clsx from "clsx";
import type { OjsVersionName, ScopeSummary } from "@/lib/export/ojs-types";
import { Button, Card, buttonClass } from "@/components/ui/primitives";
import { ProblemList } from "@/components/publish/ProblemList";
import { Pill } from "@/components/publish/StatusChip";
import { ISSUE_NOTE, OJS_API_NOTES } from "@/components/publish/copy";

type Props = { s: ScopeSummary; busy: boolean; error: string; onSend: () => void; onDownload: () => void };

const VERSIONS: OjsVersionName[] = ["3.3", "3.4", "3.5"];

export function OjsCard({ s, busy, error, onSend, onDownload }: Props) {
  const [version, setVersion] = useState<OjsVersionName>(s.ojsVersion);
  const errors = s.ojsProblems.filter((p) => p.severity === "error").length;
  const apiPossible = s.scope === "article" && version !== "3.3";
  const canSend = apiPossible && s.configured.ojsApi && s.canPublish && version === s.ojsVersion;
  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-start gap-4 p-5">
        <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-aqua-500 text-white shadow-sm">
          <Server className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-slate-900">Publish to OJS</h3>
          <p className="mt-0.5 text-sm text-slate-500">Native XML package with HTML and JATS galleys, supplements, authors, references and {s.scope === "issue" ? "the issue" : "issue details"}.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {s.configured.ojs ? <Pill tone="green">OJS site saved</Pill> : <Pill tone="slate">No OJS site yet</Pill>}
            {s.configured.ojsApi ? <Pill tone="violet">API token saved</Pill> : <Pill tone="slate">Package only</Pill>}
            <Pill tone="slate">
              {s.articleCount} article{s.articleCount === 1 ? "" : "s"}
            </Pill>
          </div>
        </div>
      </div>
      <div className="flex-1 space-y-4 px-5 pb-5">
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-slate-700">Package for</p>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1" role="radiogroup" aria-label="OJS version">
            {VERSIONS.map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={version === v}
                onClick={() => setVersion(v)}
                className={clsx("rounded-lg py-1.5 text-sm font-medium transition", version === v ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200" : "text-slate-500 hover:text-slate-800")}
              >
                OJS {v}
              </button>
            ))}
          </div>
        </div>
        <ProblemList problems={s.ojsProblems} okText="Ready to package. Import it in OJS › Tools › Import/Export › Native XML." />
        {s.scope === "issue" && <p className="text-xs text-slate-500">{ISSUE_NOTE}</p>}
        {apiPossible && (
          <div className="rounded-xl bg-sky-50 p-3 text-xs text-sky-900 ring-1 ring-sky-200">
            <p className="flex items-center gap-1.5 font-semibold">
              <Info className="size-3.5" /> What “Send to OJS” can do
            </p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {OJS_API_NOTES.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        )}
        {s.scope === "article" && version === "3.3" && <p className="text-xs text-slate-500">OJS 3.3’s REST API can’t add authors or files to a publication, so 3.3 journals use the package.</p>}
        {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-[13px] font-medium text-rose-700 ring-1 ring-rose-200">{error}</p>}
        {apiPossible && !s.configured.ojsApi && s.canManage && (
          <p className="text-xs text-slate-500">
            Add the OJS address and an API token in{" "}
            <Link href={`/journals/${s.journalId}/integrations`} className="font-medium text-aqua-700 hover:underline">
              Integrations
            </Link>{" "}
            to send directly.
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/60 p-4">
        {s.canExport && (
          <a href={`/api/integrations/ojs/${s.scope}/${s.id}?version=${version}`} download onClick={onDownload} className={buttonClass(apiPossible ? "secondary" : "primary", "md", "flex-1")}>
            <Download className="size-4" /> Native XML
          </a>
        )}
        {apiPossible && (
          <Button className="flex-1" disabled={!canSend || busy || errors > 0} onClick={onSend} title={canSend ? undefined : "Save an API token for this OJS version in Integrations"}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />} Send to OJS
          </Button>
        )}
      </div>
    </Card>
  );
}
