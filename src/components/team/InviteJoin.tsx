"use client";

import { useActionState, useState, useTransition } from "react";
import clsx from "clsx";
import { Loader2 } from "lucide-react";
import { acceptInvite, joinWithLogin, joinWithRegister, type JoinState } from "@/app/invite/actions";
import { Button, Field, inputClass } from "@/components/ui/primitives";

function FormError({ state }: { state: JoinState }) {
  if (!state?.error) return null;
  return <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200">{state.error}</div>;
}

export function AcceptButton({ token }: { token: string }) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<JoinState>();
  return (
    <div className="space-y-3">
      <FormError state={state} />
      <Button size="lg" className="w-full" disabled={pending} onClick={() => start(async () => setState(await acceptInvite(token)))}>
        {pending && <Loader2 className="size-4 animate-spin" />} Accept and join
      </Button>
    </div>
  );
}

function LoginJoin({ token, email }: { token: string; email: string }) {
  const [state, action, pending] = useActionState(joinWithLogin.bind(null, token), undefined);
  return (
    <form action={action} className="space-y-4">
      <FormError state={state} />
      <Field label="Email address" error={state?.fields?.email?.[0]}>
        <input name="email" type="email" defaultValue={email} readOnly autoComplete="email" className={`${inputClass} bg-slate-50`} />
      </Field>
      <Field label="Password" error={state?.fields?.password?.[0]}>
        <input name="password" type="password" required autoComplete="current-password" className={inputClass} />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" />} Sign in and join
      </Button>
    </form>
  );
}

function RegisterJoin({ token, email }: { token: string; email: string }) {
  const [state, action, pending] = useActionState(joinWithRegister.bind(null, token), undefined);
  return (
    <form action={action} className="space-y-4">
      <FormError state={state} />
      <Field label="Full name" error={state?.fields?.name?.[0]}>
        <input name="name" required autoComplete="name" className={inputClass} />
      </Field>
      <Field label="Email address" hint="From the invite" error={state?.fields?.email?.[0]}>
        <input name="email" type="email" defaultValue={email} readOnly autoComplete="email" className={`${inputClass} bg-slate-50`} />
      </Field>
      <Field label="Password" hint="8+ characters, a letter and a number" error={state?.fields?.password?.[0]}>
        <input name="password" type="password" required autoComplete="new-password" className={inputClass} />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" />} Create account and join
      </Button>
    </form>
  );
}

export function JoinForms({ token, email, hasAccount }: { token: string; email: string; hasAccount: boolean }) {
  const [tab, setTab] = useState<"login" | "register">(hasAccount ? "login" : "register");
  return (
    <div>
      <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="tablist">
        {(["register", "login"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={clsx("rounded-lg py-2 text-sm font-medium transition", tab === t ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800")}
          >
            {t === "register" ? "New to Aquarius" : "I have an account"}
          </button>
        ))}
      </div>
      {tab === "login" ? <LoginJoin token={token} email={email} /> : <RegisterJoin token={token} email={email} />}
    </div>
  );
}
