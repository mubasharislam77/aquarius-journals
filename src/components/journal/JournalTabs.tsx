"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import clsx from "clsx";
import { Award, FileText, KanbanSquare, Layers, Plug, Settings, Users } from "lucide-react";

export function JournalTabs({ journalId }: { journalId: string }) {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    nav.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);
  const base = `/journals/${journalId}`;
  const tabs = [
    { href: base, label: "Articles", icon: FileText, active: pathname === base },
    { href: `${base}/board`, label: "Board", icon: KanbanSquare, active: pathname.startsWith(`${base}/board`) },
    { href: `${base}/issues`, label: "Issues", icon: Layers, active: pathname.startsWith(`${base}/issues`) },
    { href: `${base}/indexing`, label: "Indexing", icon: Award, active: pathname.startsWith(`${base}/indexing`) },
    { href: `${base}/team`, label: "Team", icon: Users, active: pathname.startsWith(`${base}/team`) },
    { href: `${base}/integrations`, label: "Integrations", icon: Plug, active: pathname.startsWith(`${base}/integrations`) },
    { href: `${base}/settings`, label: "Settings", icon: Settings, active: pathname.startsWith(`${base}/settings`) },
  ];
  return (
    <nav ref={nav} className="flex gap-1 overflow-x-auto [scrollbar-width:none]" aria-label="Journal sections">
      {tabs.map(({ href, label, icon: Icon, active }) => (
        <Link
          key={href}
          href={href}
          aria-current={active ? "page" : undefined}
          className={clsx(
            "relative inline-flex shrink-0 items-center gap-2 px-3 py-3 text-sm font-medium transition",
            active ? "text-slate-900" : "text-slate-500 hover:text-slate-800",
          )}
        >
          <Icon className="size-4" /> {label}
          {active && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-aqua-600" />}
        </Link>
      ))}
    </nav>
  );
}
