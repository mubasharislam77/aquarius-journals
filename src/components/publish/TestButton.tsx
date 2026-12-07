"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, PlugZap, XCircle } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import type { TestResult } from "@/app/actions/integrations";

export function useConnectionTest(run: () => Promise<TestResult>) {
  const [result, setResult] = useState<TestResult | null>(null);
  const [pending, start] = useTransition();
  const test = () =>
    start(async () => {
      setResult(null);
      setResult(await run());
    });
  return { result, pending, test };
}

export function TestButton({ label, pending, onClick, disabled }: { label: string; pending: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <Button type="button" variant="secondary" onClick={onClick} disabled={pending || disabled}>
      {pending ? <Loader2 className="size-4 animate-spin" /> : <PlugZap className="size-4" />} {label}
    </Button>
  );
}

export function TestOutcome({ result }: { result: TestResult | null }) {
  if (!result) return null;
  return (
    <p role="status" className={`flex gap-2 rounded-xl px-3 py-2 text-[13px] ring-1 ${result.ok ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-rose-50 text-rose-800 ring-rose-200"}`}>
      {result.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <XCircle className="mt-0.5 size-4 shrink-0" />}
      <span className="min-w-0 break-words">{result.message}</span>
    </p>
  );
}
