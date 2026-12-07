"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { login, register, type AuthState } from "@/app/actions/auth";
import { Button, Field, inputClass } from "@/components/ui/primitives";

function PasswordInput({ name, autoComplete }: { name: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input name={name} type={show ? "text" : "password"} autoComplete={autoComplete} required className={`${inputClass} pr-10`} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute inset-y-0 right-0 grid w-10 place-items-center text-slate-400 hover:text-slate-600"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

function FormError({ state }: { state: AuthState }) {
  if (!state?.error) return null;
  return <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200">{state.error}</div>;
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <FormError state={state} />
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email address" error={state?.fields?.email?.[0]}>
        <input name="email" type="email" autoComplete="email" required placeholder="you@university.edu.pk" className={inputClass} />
      </Field>
      <Field label="Password" error={state?.fields?.password?.[0]}>
        <PasswordInput name="password" autoComplete="current-password" />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" />} Sign in
      </Button>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, undefined);
  return (
    <form action={action} className="space-y-4">
      <FormError state={state} />
      <Field label="Full name" error={state?.fields?.name?.[0]}>
        <input name="name" autoComplete="name" required className={inputClass} />
      </Field>
      <Field label="Work email" error={state?.fields?.email?.[0]}>
        <input name="email" type="email" autoComplete="email" required placeholder="name@university.edu.pk" className={inputClass} />
      </Field>
      <Field label="Password" hint="8+ characters, a letter and a number" error={state?.fields?.password?.[0]}>
        <PasswordInput name="password" autoComplete="new-password" />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" />} Create account
      </Button>
    </form>
  );
}
