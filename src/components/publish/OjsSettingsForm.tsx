"use client";

import { useActionState, useRef } from "react";
import { CheckCircle2, Loader2, Server } from "lucide-react";
import clsx from "clsx";
import type { IntegrationView } from "@/lib/export/ojs-types";
import { saveOjsSettings, testOjsConnection, type SettingsState } from "@/app/actions/integrations";
import { Button, Card, Field, inputClass } from "@/components/ui/primitives";
import { SecretField } from "@/components/publish/SecretField";
import { TestButton, TestOutcome, useConnectionTest } from "@/components/publish/TestButton";

const VERSIONS = [
  { v: "3.3", note: "Package import" },
  { v: "3.4", note: "Package + API" },
  { v: "3.5", note: "Package + API + JATS" },
] as const;

export function OjsSettingsForm({ journalId, view, updatedAt }: { journalId: string; view: IntegrationView["ojs"]; updatedAt: string | null }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveOjsSettings.bind(null, journalId), undefined);
  const check = useConnectionTest(() => testOjsConnection(journalId));
  const authorId = useRef<HTMLInputElement>(null);
  const sectionId = useRef<HTMLInputElement>(null);
  const err = (k: string) => state?.fields?.[k]?.[0];
  const probe = check.result?.probe;
  const use = (ref: React.RefObject<HTMLInputElement | null>, value: number) => {
    if (ref.current) ref.current.value = String(value);
  };
  return (
    <Card className="overflow-hidden">
      <form action={action}>
        <header className="flex flex-wrap items-center gap-4 border-b border-slate-100 p-5 sm:p-6">
          <div className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-aqua-500 text-white shadow-sm">
            <Server className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-slate-900">Open Journal Systems</h2>
            <p className="text-sm text-slate-500">Where your journal is published. Used for import packages, “Send to OJS” and DOI landing pages.</p>
          </div>
        </header>
        <div className="space-y-6 p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="OJS address" hint="Site root" error={err("baseUrl")} className="sm:col-span-2">
              <input name="baseUrl" defaultValue={view.baseUrl} placeholder="https://journals.umt.edu.pk" className={inputClass} inputMode="url" />
            </Field>
            <Field label="Journal path" hint="After index.php/" error={err("journalPath")}>
              <input name="journalPath" defaultValue={view.journalPath} placeholder="sbe" className={inputClass} />
            </Field>
            <Field label="Locale" hint={view.version === "3.3" ? "e.g. en_US" : "e.g. en"} error={err("locale")}>
              <input name="locale" defaultValue={view.locale} placeholder="Automatic" className={inputClass} />
            </Field>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-[13px] font-medium text-slate-700">OJS version</legend>
            <div className="grid grid-cols-3 gap-2">
              {VERSIONS.map(({ v, note }) => (
                <label key={v} className="cursor-pointer">
                  <input type="radio" name="version" value={v} defaultChecked={view.version === v} className="peer sr-only" />
                  <span className="block rounded-xl px-3 py-2.5 text-center ring-1 ring-slate-200 transition peer-checked:bg-aqua-50 peer-checked:ring-2 peer-checked:ring-aqua-500 peer-focus-visible:ring-2 peer-focus-visible:ring-aqua-400 hover:bg-slate-50">
                    <span className="block text-sm font-semibold text-slate-900">OJS {v}</span>
                    <span className="block text-[11px] text-slate-500">{note}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <SecretField key={updatedAt ?? "new"} label="API token" name="apiToken" clearName="clearToken" saved={view.hasToken} error={view.tokenError} hint="OJS › your profile › API Key" placeholder="Paste the API key" />
          <details className="group rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
            <summary className="cursor-pointer text-sm font-semibold text-slate-800">Import and API details</summary>
            <p className="mt-1 text-xs text-slate-500">Defaults match a standard OJS install. Change them only if your journal renamed sections, roles or file components.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Section abbreviation" error={err("sectionRef")}>
                <input name="sectionRef" defaultValue={view.sectionRef} className={inputClass} />
              </Field>
              <Field label="Section ID" hint="API only" error={err("sectionId")}>
                <input ref={sectionId} name="sectionId" defaultValue={view.sectionId ?? ""} inputMode="numeric" className={inputClass} />
              </Field>
              <Field label="Author role name" error={err("authorGroupRef")}>
                <input name="authorGroupRef" defaultValue={view.authorGroupRef} className={inputClass} />
              </Field>
              <Field label="Author role ID" hint="API only" error={err("authorGroupId")}>
                <input ref={authorId} name="authorGroupId" defaultValue={view.authorGroupId ?? ""} inputMode="numeric" className={inputClass} />
              </Field>
              <Field label="Article file component" error={err("genre")}>
                <input name="genre" defaultValue={view.genre} className={inputClass} />
              </Field>
              <Field label="Component ID" hint="API only, usually 1" error={err("genreId")}>
                <input name="genreId" defaultValue={view.genreId ?? ""} inputMode="numeric" className={inputClass} />
              </Field>
              <Field label="Uploader username" hint="Optional" error={err("uploader")}>
                <input name="uploader" defaultValue={view.uploader} placeholder="The importing user" className={inputClass} />
              </Field>
              <Field label="Landing page pattern" hint="Optional" error={err("landingTemplate")}>
                <input name="landingTemplate" defaultValue={view.landingTemplate} placeholder="{base}/index.php/{path}/article/view/{urlPath}" className={inputClass} />
              </Field>
            </div>
          </details>
          <TestOutcome result={check.result} />
          {probe && (probe.authorGroupId || probe.sections.length > 0) && (
            <div className="flex flex-wrap gap-2 text-xs">
              {probe.authorGroupId && (
                <button type="button" onClick={() => use(authorId, probe.authorGroupId!)} className="rounded-full bg-aqua-50 px-3 py-1 font-medium text-aqua-800 ring-1 ring-aqua-200 hover:bg-aqua-100">
                  Use Author role ID {probe.authorGroupId}
                </button>
              )}
              {probe.sections.map((s) => (
                <button key={s.id} type="button" onClick={() => use(sectionId, s.id)} className="rounded-full bg-white px-3 py-1 font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
                  Section {s.abbrev || s.title} = {s.id}
                </button>
              ))}
            </div>
          )}
        </div>
        <footer className={clsx("flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:px-6")}>
          {state?.error && <span className="mr-auto text-sm font-medium text-rose-600">{state.error}</span>}
          {state?.savedAt && !pending && (
            <span className="mr-auto inline-flex items-center gap-1.5 text-sm text-emerald-600">
              <CheckCircle2 className="size-4" /> Saved
            </span>
          )}
          <TestButton label="Test connection" pending={check.pending} onClick={check.test} disabled={!view.baseUrl || !view.hasToken} />
          <Button type="submit" disabled={pending}>
            {pending && <Loader2 className="size-4 animate-spin" />} Save OJS settings
          </Button>
        </footer>
      </form>
    </Card>
  );
}
