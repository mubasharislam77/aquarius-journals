"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";

export async function uploadImage(articleId: string, file: File): Promise<{ id: string } | { error: string }> {
  const form = new FormData();
  form.set("file", file);
  try {
    const res = await fetch(`/api/articles/${articleId}/assets`, { method: "POST", body: form });
    const data = (await res.json()) as { ok: boolean; id?: string; error?: string };
    return data.ok && data.id ? { id: data.id } : { error: data.error ?? "Upload failed." };
  } catch {
    return { error: "Upload failed." };
  }
}

export function FigureBlock({ articleId, assetId, onAsset }: { articleId: string; assetId?: string; onAsset: (id: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setError("");
    const result = await uploadImage(articleId, file);
    setBusy(false);
    if ("id" in result) onAsset(result.id);
    else setError(result.error);
  };
  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        void pick(e.dataTransfer.files[0]);
      }}
    >
      <input ref={input} type="file" accept="image/png,image/jpeg,image/gif,image/webp" className="hidden" onChange={(e) => void pick(e.target.files?.[0])} />
      {assetId ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/assets/${assetId}`} alt="Figure" className="mx-auto max-h-96 rounded" />
      ) : (
        <button onClick={() => input.current?.click()} className="flex w-full flex-col items-center gap-2 rounded-lg border-2 border-dashed border-slate-300 py-10 font-sans text-sm text-slate-500 hover:border-aqua-400 hover:text-aqua-700">
          {busy ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
          {busy ? "Uploading…" : "Drop an image or click to upload"}
        </button>
      )}
      {assetId && (
        <button onClick={() => input.current?.click()} className="mt-2 font-sans text-xs font-medium text-aqua-700 hover:text-aqua-900">
          {busy ? "Uploading…" : "Replace image"}
        </button>
      )}
      {error && <p className="mt-2 font-sans text-xs text-rose-600">{error}</p>}
    </div>
  );
}
