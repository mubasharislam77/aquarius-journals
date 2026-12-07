"use client";

import { useActionState, useRef, useState } from "react";
import { BookMarked, CheckCircle2, Loader2, Palette, Settings2 } from "lucide-react";
import type { JournalFormState } from "@/app/actions/journals";
import { CITATION_STYLES, REF_DISPLAY, type GalleyTemplate, type JournalDTO } from "@/lib/types";
import { IssnLookup, type LookupResult } from "@/components/journal/IssnLookup";
import { TemplatePicker } from "@/components/journal/TemplatePicker";
import { isValidIssn } from "@/lib/validators";
import { Button, Card, Field, inputClass } from "@/components/ui/primitives";
import { languageOptions } from "@/lib/rtl";

const ACCENTS = ["#0e7490", "#4f46e5", "#047857", "#b45309", "#be123c", "#7c3aed", "#0f172a"];
const LICENSES = [
  ["https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0"],
  ["https://creativecommons.org/licenses/by-nc/4.0/", "CC BY-NC 4.0"],
  ["https://creativecommons.org/licenses/by-nc-nd/4.0/", "CC BY-NC-ND 4.0"],
  ["https://creativecommons.org/licenses/by-sa/4.0/", "CC BY-SA 4.0"],
];

type Action = (state: JournalFormState, form: FormData) => Promise<JournalFormState>;

function IssnField({ name, label, value, setValue, error }: { name: string; label: string; value: string; setValue: (v: string) => void; error?: string }) {
  const status = !value ? null : isValidIssn(value) ? "ok" : "bad";
  return (
    <Field label={label} hint={status === "ok" ? <span className="text-emerald-600">Checksum valid</span> : undefined} error={error || (status === "bad" && "Checksum doesn’t match, so check the digits.")}>
      <input name={name} value={value} onChange={(e) => setValue(e.target.value.toUpperCase())} placeholder="1234-567X" className={inputClass} />
    </Field>
  );
}

export function JournalForm({ action, journal, submitLabel, defaultPublisher = "" }: { action: Action; journal?: JournalDTO; submitLabel: string; defaultPublisher?: string }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [accent, setAccent] = useState(journal?.accent ?? ACCENTS[0]);
  const [template, setTemplate] = useState<GalleyTemplate>(journal?.template ?? "scholarly");
  const [issnOnline, setIssnOnline] = useState(journal?.issnOnline ?? "");
  const [issnPrint, setIssnPrint] = useState(journal?.issnPrint ?? "");
  const form = useRef<HTMLFormElement>(null);
  const err = (k: string) => state?.fields?.[k]?.[0];
  const fill = (j: LookupResult) => {
    const set = (name: string, value: string) => {
      const el = form.current?.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null;
      if (el && value && (!el.value || name !== "name")) el.value = value;
    };
    set("name", j.title);
    set("publisher", j.publisher);
    set("homepage", j.homepage);
    if (j.license && LICENSES.some(([u]) => j.license.startsWith(u.replace(/\/$/, "")))) set("license", LICENSES.find(([u]) => j.license.startsWith(u.replace(/\/$/, "")))![0]);
    if (j.issnOnline) setIssnOnline(j.issnOnline);
    if (j.issnPrint) setIssnPrint(j.issnPrint);
  };
  const head = (Icon: typeof BookMarked, title: string, text: string) => (
    <div className="mb-5 flex items-start gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-aqua-50 text-aqua-700 ring-1 ring-aqua-100">
        <Icon className="size-4" />
      </span>
      <div>
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        <p className="text-xs text-slate-500">{text}</p>
      </div>
    </div>
  );
  return (
    <form ref={form} action={formAction} className="space-y-6">
      {state?.error && <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200">{state.error}</div>}
      <Card className="p-5 sm:p-6">
        {head(BookMarked, "Identity", "How the journal is named and identified in XML, galleys and indexes.")}
        <div className="grid gap-4 sm:grid-cols-2">
          <IssnLookup issn={() => issnOnline || issnPrint} onFound={fill} />
          <Field label="Journal title" error={err("name")} className="sm:col-span-2">
            <input name="name" required defaultValue={journal?.name} placeholder="Journal of Management and Research" className={inputClass} />
          </Field>
          <Field label="Abbreviation" hint="Used as the journal ID" error={err("abbreviation")}>
            <input name="abbreviation" defaultValue={journal?.abbreviation} placeholder="JMR" className={inputClass} />
          </Field>
          <Field label="Publisher" error={err("publisher")}>
            <input name="publisher" defaultValue={journal ? journal.publisher : defaultPublisher} placeholder="University of Management and Technology" className={inputClass} />
          </Field>
          <IssnField name="issnOnline" label="Electronic ISSN" value={issnOnline} setValue={setIssnOnline} error={err("issnOnline")} />
          <IssnField name="issnPrint" label="Print ISSN" value={issnPrint} setValue={setIssnPrint} error={err("issnPrint")} />
          <Field label="DOI prefix" hint="From your Crossref membership" error={err("doiPrefix")}>
            <input name="doiPrefix" defaultValue={journal?.doiPrefix} placeholder="10.12345" className={inputClass} />
          </Field>
          <Field label="Website" hint="Optional" error={err("homepage")}>
            <input name="homepage" type="url" defaultValue={journal?.homepage} placeholder="https://journals.umt.edu.pk/jmr" className={inputClass} />
          </Field>
          <Field label="Default language" error={err("language")}>
            <select name="language" defaultValue={journal?.language ?? "en"} className={inputClass}>
              {languageOptions(journal?.language).map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Card>
      <Card className="p-5 sm:p-6">
        {head(Settings2, "Production defaults", "Every new article starts with these. You can still change them per article.")}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Citation style" error={err("citationStyle")}>
            <select name="citationStyle" defaultValue={journal?.citationStyle ?? "apa"} className={inputClass}>
              {Object.entries(CITATION_STYLES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Licence" error={err("license")}>
            <select name="license" defaultValue={journal?.license || LICENSES[0][0]} className={inputClass}>
              {LICENSES.map(([url, name]) => (
                <option key={url} value={url}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="References in the XML" hint="How ref-list entries are written" error={err("refDisplay")} className="sm:col-span-2">
            <select name="refDisplay" defaultValue={journal?.refDisplay ?? "structured"} className={inputClass}>
              {Object.entries(REF_DISPLAY).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <label className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 sm:col-span-2">
            <input type="checkbox" name="crossmark" defaultChecked={journal?.crossmark} className="mt-0.5 size-4 rounded text-aqua-600" />
            <span>
              <span className="block text-[13px] font-medium text-slate-800">Show the Crossmark button on galleys</span>
              <span className="block text-xs text-slate-500">Only for Crossref members who have registered Crossmark. It links readers to updates and retractions.</span>
            </span>
          </label>
        </div>
      </Card>
      <Card className="p-5 sm:p-6">
        {head(Palette, "Look and feel", "Brand colour and the galley template readers see.")}
        <span className="mb-2 block text-[13px] font-medium text-slate-700">Brand colour</span>
        <input type="hidden" name="accent" value={accent} />
        <div className="flex flex-wrap items-center gap-2">
          {ACCENTS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setAccent(c)}
              className={`size-9 rounded-full ring-offset-2 transition ${accent === c ? "ring-2 ring-slate-900" : "hover:scale-105"}`}
              style={{ background: c }}
              aria-label={`Use colour ${c}`}
            />
          ))}
          <label className="ml-1 inline-flex items-center gap-2 rounded-full bg-slate-50 py-1 pr-3 pl-1 text-xs text-slate-600 ring-1 ring-slate-200">
            <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="size-7 cursor-pointer rounded-full border-0 bg-transparent p-0" aria-label="Custom colour" />
            Custom
          </label>
        </div>
        <span className="mt-6 mb-2 block text-[13px] font-medium text-slate-700">Galley template</span>
        <input type="hidden" name="template" value={template} />
        <TemplatePicker value={template} onChange={setTemplate} accent={accent} />
      </Card>
      <div className="sticky bottom-3 z-10 flex items-center justify-end gap-3 rounded-2xl bg-white/80 p-2 backdrop-blur sm:static sm:bg-transparent sm:p-0">
        {state?.savedAt && (
          <span className="inline-flex items-center gap-1.5 text-sm text-emerald-600">
            <CheckCircle2 className="size-4" /> Saved
          </span>
        )}
        <Button type="submit" size="lg" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" />} {submitLabel}
        </Button>
      </div>
    </form>
  );
}
