"use client";

import { useActionState } from "react";
import { BadgeCheck, CheckCircle2, FlaskConical, Loader2 } from "lucide-react";
import type { IntegrationView } from "@/lib/export/ojs-types";
import { saveCrossrefSettings, testCrossrefConnection, type SettingsState } from "@/app/actions/integrations";
import { Button, Card, Field, inputClass } from "@/components/ui/primitives";
import { SecretField } from "@/components/publish/SecretField";
import { TestButton, TestOutcome, useConnectionTest } from "@/components/publish/TestButton";

type Props = { journalId: string; view: IntegrationView["crossref"]; updatedAt: string | null; defaults: { name: string; email: string } };

export function CrossrefSettingsForm({ journalId, view, updatedAt, defaults }: Props) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveCrossrefSettings.bind(null, journalId), undefined);
  const check = useConnectionTest(() => testCrossrefConnection(journalId));
  const err = (k: string) => state?.fields?.[k]?.[0];
  return (
    <Card className="overflow-hidden">
      <form action={action}>
        <header className="flex flex-wrap items-center gap-4 border-b border-slate-100 p-5 sm:p-6">
          <div className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-amber-500 to-rose-500 text-white shadow-sm">
            <BadgeCheck className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-slate-900">Crossref</h2>
            <p className="text-sm text-slate-500">Register DOIs with your own Crossref membership. Deposits go straight from this server to Crossref.</p>
          </div>
        </header>
        <div className="space-y-5 p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Username" hint="Email or role" error={err("username")}>
              <input name="username" defaultValue={view.username} autoComplete="off" placeholder="you@umt.edu.pk" className={inputClass} />
            </Field>
            <Field label="Role" hint="Optional" error={err("role")}>
              <input name="role" defaultValue={view.role} autoComplete="off" placeholder="umtl" className={inputClass} />
            </Field>
          </div>
          <SecretField key={updatedAt ?? "new"} label="Password" name="password" clearName="clearPassword" saved={view.hasPassword} error={view.passwordError} hint="Stored encrypted" placeholder="Crossref password" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Depositor name" error={err("depositorName")}>
              <input name="depositorName" defaultValue={view.depositorName} placeholder={defaults.name} className={inputClass} />
            </Field>
            <Field label="Registrant" hint="Your organisation" error={err("registrant")}>
              <input name="registrant" defaultValue={view.registrant} placeholder={defaults.name} className={inputClass} />
            </Field>
            <Field label="Email for deposit notices" error={err("email")} className="sm:col-span-2">
              <input name="email" type="email" defaultValue={view.email} placeholder={defaults.email} className={inputClass} />
            </Field>
          </div>
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
            <input type="checkbox" name="testMode" defaultChecked={view.testMode} className="mt-1 size-4 accent-amber-600" />
            <span>
              <span className="flex items-center gap-1.5 text-sm font-semibold text-amber-900">
                <FlaskConical className="size-4" /> Test mode
              </span>
              <span className="mt-0.5 block text-xs text-amber-800">Deposits go to test.crossref.org and register nothing. Crossref enables test access on request (support@crossref.org). Turn off to register real DOIs.</span>
            </span>
          </label>
          <TestOutcome result={check.result} />
        </div>
        <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:px-6">
          {state?.error && <span className="mr-auto text-sm font-medium text-rose-600">{state.error}</span>}
          {state?.savedAt && !pending && (
            <span className="mr-auto inline-flex items-center gap-1.5 text-sm text-emerald-600">
              <CheckCircle2 className="size-4" /> Saved
            </span>
          )}
          <TestButton label="Check credentials" pending={check.pending} onClick={check.test} disabled={!view.hasPassword} />
          <Button type="submit" disabled={pending}>
            {pending && <Loader2 className="size-4 animate-spin" />} Save Crossref settings
          </Button>
        </footer>
      </form>
    </Card>
  );
}
