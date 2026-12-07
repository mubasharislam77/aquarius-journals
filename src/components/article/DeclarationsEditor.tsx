"use client";

import { useCallback, useState } from "react";
import { Sparkles } from "lucide-react";
import { saveDeclarations } from "@/app/actions/articles";
import type { Author, Declarations } from "@/lib/types";
import { Card, inputClass } from "@/components/ui/primitives";
import { SaveIndicator, useAutosave } from "@/components/article/autosave";

const FIELDS: { key: keyof Declarations; label: string; help: string; templates: string[] }[] = [
  { key: "contributions", label: "Author contributions", help: "Generated from the CRediT roles on the Authors step, or write your own.", templates: [] },
  {
    key: "conflicts",
    label: "Conflict of interest",
    help: "Required by most indexers.",
    templates: ["The authors declare no conflict of interest.", "The authors declare the following competing interests: "],
  },
  {
    key: "funding",
    label: "Funding",
    help: "Name each funder and grant number.",
    templates: ["This research received no external funding.", "This work was supported by the Higher Education Commission of Pakistan under grant no. "],
  },
  {
    key: "dataAvailability",
    label: "Data availability",
    help: "Where readers can find the data.",
    templates: ["The data supporting this study are available from the corresponding author on reasonable request.", "The data are openly available at ", "No new data were created or analysed in this study."],
  },
  {
    key: "ethics",
    label: "Ethics approval",
    help: "Committee name and approval number.",
    templates: ["This study was approved by the Institutional Review Board of [institution] (approval no. ).", "Not applicable."],
  },
  {
    key: "consent",
    label: "Informed consent",
    help: "",
    templates: ["Informed consent was obtained from all participants.", "Not applicable."],
  },
  {
    key: "aiDisclosure",
    label: "Use of generative AI",
    help: "Many publishers now require this.",
    templates: ["No generative AI tools were used in preparing this manuscript.", "The authors used [tool] to improve language and readability. The authors reviewed and edited the output and take full responsibility for the content."],
  },
  { key: "acknowledgements", label: "Acknowledgements", help: "", templates: [] },
];

function creditStatement(authors: Author[]) {
  return authors
    .filter((a) => a.credit.length)
    .map((a) => `${[a.given, a.surname].filter(Boolean).join(" ")}: ${a.credit.join(", ")}.`)
    .join(" ");
}

export function DeclarationsEditor({ articleId, initial, authors }: { articleId: string; initial: Declarations; authors: Author[] }) {
  const [d, setD] = useState(initial);
  const save = useCallback((v: Declarations) => saveDeclarations(articleId, v), [articleId]);
  const { status, error } = useAutosave(d, save);
  const generated = creditStatement(authors);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <SaveIndicator status={status} error={error} />
      </div>
      {FIELDS.map((f) => (
        <Card key={f.key} className="p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label htmlFor={f.key} className="text-sm font-semibold text-slate-900">
              {f.label}
            </label>
            {f.help && <span className="text-xs text-slate-400">{f.help}</span>}
          </div>
          <textarea id={f.key} rows={3} value={d[f.key]} onChange={(e) => setD((p) => ({ ...p, [f.key]: e.target.value }))} className={`${inputClass} mt-2 leading-relaxed`} />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {f.key === "contributions" && (
              <button
                type="button"
                disabled={!generated}
                onClick={() => setD((p) => ({ ...p, contributions: generated }))}
                className="inline-flex items-center gap-1.5 rounded-lg bg-aqua-50 px-2.5 py-1 text-xs font-medium text-aqua-800 ring-1 ring-aqua-200 hover:bg-aqua-100 disabled:opacity-50"
                title={generated ? "" : "Tick CRediT roles on the Authors step first"}
              >
                <Sparkles className="size-3.5" /> Generate from CRediT roles
              </button>
            )}
            {f.templates.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setD((p) => ({ ...p, [f.key]: t }))}
                className="max-w-full truncate rounded-lg bg-slate-50 px-2.5 py-1 text-xs text-slate-600 ring-1 ring-slate-200 hover:bg-white hover:text-slate-900"
              >
                {t.length > 70 ? `${t.slice(0, 70)}…` : t}
              </button>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
