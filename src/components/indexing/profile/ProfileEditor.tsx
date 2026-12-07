"use client";

import type { JournalProfile } from "@/lib/indexing/types";
import { SaveIndicator } from "@/components/article/autosave";
import { useProfile } from "@/components/indexing/profile/useProfile";
import { BasicsSection } from "@/components/indexing/profile/BasicsSection";
import { PoliciesSection } from "@/components/indexing/profile/PoliciesSection";
import { IndexingSection } from "@/components/indexing/profile/IndexingSection";
import { BoardEditor } from "@/components/indexing/profile/BoardEditor";

const JUMPS = [
  ["basics", "Basics"],
  ["website", "Website"],
  ["board", "Board"],
  ["policies", "Peer review"],
  ["access", "Access"],
  ["ethics", "Ethics"],
  ["archiving", "Archiving"],
  ["indexing", "Indexing"],
] as const;

export function ProfileEditor({ journalId, initial, homepage }: { journalId: string; initial: JournalProfile; homepage: string }) {
  const { profile: p, set, board, status, error } = useProfile(journalId, initial);
  return (
    <div className="grid gap-6 lg:grid-cols-[200px_minmax(0,1fr)]">
      <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
        <div className="mb-3">
          <SaveIndicator status={status} error={error} />
        </div>
        <nav className="flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none] lg:flex-col lg:overflow-visible" aria-label="Profile sections">
          {JUMPS.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="shrink-0 rounded-lg px-3 py-1.5 text-sm text-slate-600 ring-1 ring-slate-200 hover:bg-white hover:text-slate-900 lg:ring-0">
              {label}
            </a>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 space-y-6">
        <BasicsSection p={p} set={set} homepage={homepage} />
        <BoardEditor board={p.board} ops={board} home={p.country || "Pakistan"} />
        <PoliciesSection p={p} set={set} />
        <IndexingSection p={p} set={set} />
      </div>
    </div>
  );
}
