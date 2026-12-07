"use client";

import { ArrowDown, ArrowUp, Plus, Trash2, UsersRound } from "lucide-react";
import { BOARD_ROLES, type BoardMember } from "@/lib/indexing/types";
import { COUNTRY_LIST, detectCountry } from "@/lib/indexing/countries";
import { isValidOrcid } from "@/lib/validators";
import { Button, Card, Field, inputClass } from "@/components/ui/primitives";
import type { useProfile } from "@/components/indexing/profile/useProfile";

type Ops = ReturnType<typeof useProfile>["board"];

function MemberRow({ m, i, last, ops, home }: { m: BoardMember; i: number; last: boolean; ops: Ops; home: string }) {
  const up = (patch: Partial<BoardMember>) => ops.update(m.id, patch);
  const orcidBad = m.orcid && !isValidOrcid(m.orcid.replace(/^https?:\/\/orcid\.org\//, ""));
  const country = m.country || detectCountry(m.affiliation);
  return (
    <li className="rounded-xl p-4 ring-1 ring-slate-200/80">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2">
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-600">{i + 1}</span>
          {country && <span className={`truncate rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ${country === home ? "bg-slate-50 text-slate-600 ring-slate-200" : "bg-emerald-50 text-emerald-700 ring-emerald-200"}`}>{country}</span>}
        </span>
        <span className="flex shrink-0 gap-1">
          <Button type="button" variant="ghost" size="sm" aria-label="Move up" disabled={i === 0} onClick={() => ops.move(m.id, -1)}>
            <ArrowUp className="size-3.5" />
          </Button>
          <Button type="button" variant="ghost" size="sm" aria-label="Move down" disabled={last} onClick={() => ops.move(m.id, 1)}>
            <ArrowDown className="size-3.5" />
          </Button>
          <Button type="button" variant="ghost" size="sm" aria-label="Remove member" onClick={() => ops.remove(m.id)} className="hover:text-rose-600">
            <Trash2 className="size-3.5" />
          </Button>
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Name">
          <input value={m.name} onChange={(e) => up({ name: e.target.value })} placeholder="Prof. Dr. Ayesha Khan" className={inputClass} />
        </Field>
        <Field label="Role">
          <select value={m.role} onChange={(e) => up({ role: e.target.value })} className={inputClass}>
            {BOARD_ROLES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </Field>
        <Field label="Country">
          <input value={m.country} list="aq-countries" onChange={(e) => up({ country: e.target.value })} placeholder={detectCountry(m.affiliation) || "Pakistan"} className={inputClass} />
        </Field>
        <Field label="Affiliation" className="sm:col-span-2">
          <input value={m.affiliation} onChange={(e) => up({ affiliation: e.target.value })} placeholder="Department, University, City" className={inputClass} />
        </Field>
        <Field label="ORCID iD" error={orcidBad ? "Checksum doesn’t match." : undefined}>
          <input value={m.orcid} onChange={(e) => up({ orcid: e.target.value.trim() })} placeholder="0000-0002-1825-0097" className={inputClass} />
        </Field>
      </div>
    </li>
  );
}

export function BoardEditor({ board, ops, home }: { board: BoardMember[]; ops: Ops; home: string }) {
  const known = board.map((m) => m.country || detectCountry(m.affiliation)).filter(Boolean);
  const foreign = known.filter((c) => c !== home).length;
  const advisory = board.filter((m) => /advisory/i.test(m.role)).length;
  return (
    <Card id="board" className="scroll-mt-24 p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-aqua-50 text-aqua-700 ring-1 ring-aqua-100">
            <UsersRound className="size-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Editorial and advisory boards</h2>
            <p className="text-xs text-slate-500">HEC asks for a separate advisory board; DOAJ for at least five editors with affiliations.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700 ring-1 ring-slate-200">{board.length} members</span>
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700 ring-1 ring-emerald-200">{board.length ? Math.round((foreign / board.length) * 100) : 0}% international</span>
          <span className="rounded-full bg-violet-50 px-2 py-0.5 text-violet-700 ring-1 ring-violet-200">{advisory} advisory</span>
        </div>
      </div>
      <datalist id="aq-countries">
        {COUNTRY_LIST.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      {board.length ? (
        <ol className="space-y-3">
          {board.map((m, i) => (
            <MemberRow key={m.id} m={m} i={i} last={i === board.length - 1} ops={ops} home={home} />
          ))}
        </ol>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">No board members yet. Start with the Editor-in-Chief.</p>
      )}
      <Button type="button" variant="secondary" className="mt-4" onClick={ops.add}>
        <Plus className="size-4" /> Add member
      </Button>
    </Card>
  );
}
