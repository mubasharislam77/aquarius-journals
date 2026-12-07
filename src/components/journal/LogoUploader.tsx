"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/primitives";

export function LogoUploader({ journalId, hasLogo, version, monogram, accent, institution }: { journalId: string; hasLogo: boolean; version: string; monogram: string; accent: string; institution?: { shortName: string; logo: string } | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const send = async (method: "POST" | "DELETE", file?: File) => {
    setBusy(true);
    setError("");
    let body: FormData | undefined;
    if (file) {
      body = new FormData();
      body.set("file", file);
    }
    const res = await fetch(`/api/journals/${journalId}/logo`, { method, body });
    const data = (await res.json().catch(() => ({ ok: false, error: "Upload failed." }))) as { ok: boolean; error?: string };
    setBusy(false);
    if (!data.ok) return setError(data.error ?? "Upload failed.");
    router.refresh();
  };
  const useInstitutionLogo = async () => {
    if (!institution) return;
    const res = await fetch(institution.logo);
    if (!res.ok) return setError("Couldn’t load the logo.");
    const blob = await res.blob();
    await send("POST", new File([blob], `${institution.shortName.toLowerCase()}-logo.png`, { type: blob.type || "image/png" }));
  };
  return (
    <Card className="p-6">
      <h2 className="text-sm font-semibold text-slate-900">Logo</h2>
      <p className="mt-1 text-xs text-slate-500">Shown on the journal page and at the top of every HTML and PDF galley. PNG, JPEG or WebP, up to 1 MB. A wide logo on a transparent background works best.</p>
      <div className="mt-4 flex flex-wrap items-center gap-5">
        <div className="grid h-24 w-44 place-items-center overflow-hidden rounded-2xl bg-slate-50 ring-1 ring-slate-200">
          {hasLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/journals/${journalId}/logo?v=${version}`} alt="Journal logo" className="max-h-20 max-w-40 object-contain" />
          ) : (
            <span className="grid size-16 place-items-center rounded-2xl text-xl font-bold text-white" style={{ background: accent }}>
              {monogram}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && send("POST", e.target.files[0])} />
          <button type="button" onClick={() => input.current?.click()} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />} {hasLogo ? "Replace logo" : "Upload logo"}
          </button>
          {institution && (
            <button type="button" onClick={useInstitutionLogo} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-aqua-50 px-3.5 py-2 text-sm font-medium text-aqua-800 ring-1 ring-aqua-200 hover:bg-aqua-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={institution.logo} alt="" className="size-5 object-contain" /> Use the {institution.shortName} logo
            </button>
          )}
          {hasLogo && (
            <button type="button" onClick={() => send("DELETE")} disabled={busy} className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50">
              <Trash2 className="size-4" /> Remove
            </button>
          )}
        </div>
      </div>
      {error && <p className="mt-3 text-xs text-rose-600">{error}</p>}
    </Card>
  );
}
