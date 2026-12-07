"use client";

import { useState } from "react";
import clsx from "clsx";
import { ExternalLink, Monitor, Printer, RefreshCw, Smartphone, Tablet } from "lucide-react";
import { buttonClass } from "@/components/ui/primitives";

const DEVICES = [
  { key: "desktop", icon: Monitor, width: "100%", label: "Desktop" },
  { key: "tablet", icon: Tablet, width: "768px", label: "Tablet" },
  { key: "mobile", icon: Smartphone, width: "390px", label: "Phone" },
] as const;

export function PreviewFrame({ articleId }: { articleId: string }) {
  const [device, setDevice] = useState<(typeof DEVICES)[number]["key"]>("desktop");
  const [version, setVersion] = useState(0);
  const src = `/api/articles/${articleId}/export/html?v=${version}`;
  const width = DEVICES.find((d) => d.key === device)!.width;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
          {DEVICES.map(({ key, icon: Icon, label }) => (
            <button key={key} onClick={() => setDevice(key)} className={clsx("inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium", device === key ? "bg-navy-900 text-white" : "text-slate-500 hover:text-slate-900")}>
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={() => setVersion((v) => v + 1)} className={buttonClass("secondary", "sm")}>
            <RefreshCw className="size-3.5" /> Refresh
          </button>
          <a href={`/api/articles/${articleId}/export/print`} target="_blank" rel="noreferrer" className={buttonClass("secondary", "sm")}>
            <Printer className="size-3.5" /> Print / PDF
          </a>
          <a href={src} target="_blank" rel="noreferrer" className={buttonClass("secondary", "sm")}>
            <ExternalLink className="size-3.5" /> Open
          </a>
        </div>
      </div>
      <div className="rounded-2xl bg-slate-200/60 p-3 ring-1 ring-slate-200 sm:p-5">
        <iframe key={version} src={src} title="Article galley preview" className="mx-auto block h-[78vh] rounded-xl bg-white shadow-xl transition-all duration-300" style={{ width, maxWidth: "100%" }} />
      </div>
    </div>
  );
}
