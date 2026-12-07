"use client";

import Link from "next/link";
import clsx from "clsx";
import { useParams, usePathname } from "next/navigation";
import { Gauge, NotebookPen, Printer } from "lucide-react";

export function IndexingNav() {
  const { journalId } = useParams<{ journalId: string }>();
  const pathname = usePathname();
  const base = `/journals/${journalId}/indexing`;
  const tabs = [
    { href: base, label: "Readiness", icon: Gauge, active: pathname === base },
    { href: `${base}/profile`, label: "Journal profile", icon: NotebookPen, active: pathname.startsWith(`${base}/profile`) },
  ];
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav className="inline-flex rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200/70" aria-label="Indexing sections">
        {tabs.map(({ href, label, icon: Icon, active }) => (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={clsx("inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition", active ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800")}>
            <Icon className="size-4" /> {label}
          </Link>
        ))}
      </nav>
      <a href={`/api/journals/${journalId}/readiness`} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50">
        <Printer className="size-4" /> Printable report
      </a>
    </div>
  );
}
