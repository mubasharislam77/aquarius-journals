"use client";

import { useCallback, useState } from "react";
import clsx from "clsx";
import { ArrowDown, ArrowUp, Mail, Plus, Star, Trash2, UserRound } from "lucide-react";
import { saveAuthors } from "@/app/actions/articles";
import { CREDIT_ROLES, type Author } from "@/lib/types";
import { isEmail, isValidOrcid } from "@/lib/validators";
import { emptyAuthor } from "@/lib/import/apply";
import { Button, Card, EmptyState, Field, inputClass } from "@/components/ui/primitives";
import { SaveIndicator, useAutosave } from "@/components/article/autosave";

function AuthorCard({
  author,
  index,
  total,
  onChange,
  onMove,
  onRemove,
}: {
  author: Author;
  index: number;
  total: number;
  onChange: (patch: Partial<Author>) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
}) {
  const orcidBad = author.orcid !== "" && !isValidOrcid(author.orcid);
  const emailBad = author.email !== "" && !isEmail(author.email);
  const name = [author.given, author.surname].filter(Boolean).join(" ");
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-100 bg-slate-50/60 px-4 py-3 sm:px-5">
        <div className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-aqua-400 to-indigo-500 text-xs font-semibold text-white">{index + 1}</div>
        <div className="min-w-0 flex-1 basis-32 truncate text-sm font-semibold text-slate-900">{name || "New author"}</div>
        <button
          type="button"
          onClick={() => onChange({ corresponding: !author.corresponding })}
          className={clsx("order-last inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs sm:order-none font-medium ring-1 transition", author.corresponding ? "bg-amber-50 text-amber-800 ring-amber-200" : "text-slate-500 ring-slate-200 hover:bg-white")}
        >
          <Star className={clsx("size-3.5", author.corresponding && "fill-amber-400 text-amber-500")} /> Corresponding
        </button>
        <div className="flex items-center">
          <button type="button" disabled={index === 0} onClick={() => onMove(-1)} className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-30" aria-label="Move up">
            <ArrowUp className="size-4" />
          </button>
          <button type="button" disabled={index === total - 1} onClick={() => onMove(1)} className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-30" aria-label="Move down">
            <ArrowDown className="size-4" />
          </button>
          <button type="button" onClick={onRemove} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Remove author">
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
      <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
        <Field label="Given names">
          <input value={author.given} onChange={(e) => onChange({ given: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Surname">
          <input value={author.surname} onChange={(e) => onChange({ surname: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Email" error={emailBad && "Check this email address."}>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <input value={author.email} onChange={(e) => onChange({ email: e.target.value.trim() })} className={`${inputClass} pl-9`} />
          </div>
        </Field>
        <Field
          label="ORCID iD"
          hint={author.orcid && !orcidBad ? <span className="text-emerald-600">Checksum valid</span> : undefined}
          error={orcidBad && "This ORCID iD fails its checksum, so check the digits."}
        >
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 grid size-4 -translate-y-1/2 place-items-center rounded-full bg-[#a6ce39] text-[7px] font-bold text-white">iD</span>
            <input
              value={author.orcid}
              onChange={(e) => onChange({ orcid: e.target.value.replace(/^https?:\/\/orcid\.org\//, "").trim().toUpperCase() })}
              placeholder="0000-0000-0000-0000"
              className={`${inputClass} pl-9 font-mono`}
            />
          </div>
        </Field>
        <Field label="Affiliation" className="sm:col-span-2">
          <input value={author.affiliation} onChange={(e) => onChange({ affiliation: e.target.value })} placeholder="Department, University, City, Country" className={inputClass} />
        </Field>
      </div>
    </Card>
  );
}

function CreditMatrix({ authors, onToggle }: { authors: Author[]; onToggle: (id: string, role: string) => void }) {
  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-100">
            <th className="sticky left-0 bg-white px-4 py-3 text-left text-xs font-semibold text-slate-500">CRediT role</th>
            {authors.map((a, i) => (
              <th key={a.id} className="px-2 py-3 text-center text-xs font-semibold text-slate-700">
                <div className="mx-auto max-w-24 truncate">{a.surname || `Author ${i + 1}`}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {CREDIT_ROLES.map((role) => (
            <tr key={role} className="hover:bg-slate-50/60">
              <td className="sticky left-0 bg-white px-4 py-2 text-[13px] text-slate-700">{role}</td>
              {authors.map((a) => {
                const on = a.credit.includes(role);
                return (
                  <td key={a.id} className="px-2 py-1.5 text-center">
                    <button
                      type="button"
                      onClick={() => onToggle(a.id, role)}
                      aria-pressed={on}
                      aria-label={`${role} for ${a.surname || "author"}`}
                      className={clsx("mx-auto grid size-6 place-items-center rounded-md ring-1 transition", on ? "bg-aqua-600 text-white ring-aqua-600" : "bg-white text-transparent ring-slate-200 hover:ring-aqua-400")}
                    >
                      ✓
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

export function AuthorsEditor({ articleId, initial }: { articleId: string; initial: Author[] }) {
  const [authors, setAuthors] = useState(initial);
  const save = useCallback((a: Author[]) => saveAuthors(articleId, a), [articleId]);
  const { status, error } = useAutosave(authors, save);
  const update = (id: string, patch: Partial<Author>) => setAuthors((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  const move = (index: number, dir: -1 | 1) =>
    setAuthors((prev) => {
      const next = [...prev];
      [next[index], next[index + dir]] = [next[index + dir], next[index]];
      return next;
    });
  const toggleRole = (id: string, role: string) =>
    setAuthors((prev) => prev.map((a) => (a.id === id ? { ...a, credit: a.credit.includes(role) ? a.credit.filter((r) => r !== role) : [...a.credit, role] } : a)));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Button variant="secondary" onClick={() => setAuthors((prev) => [...prev, emptyAuthor()])}>
          <Plus className="size-4" /> Add author
        </Button>
        <SaveIndicator status={status} error={error} />
      </div>
      {authors.length === 0 ? (
        <EmptyState icon={<UserRound className="size-6" />} title="No authors yet" description="Add each author in byline order. Mark one as corresponding and give their email." />
      ) : (
        <div className="space-y-4">
          {authors.map((a, i) => (
            <AuthorCard
              key={a.id}
              author={a}
              index={i}
              total={authors.length}
              onChange={(patch) => update(a.id, patch)}
              onMove={(dir) => move(i, dir)}
              onRemove={() => window.confirm(`Remove ${a.given} ${a.surname}?`.trim()) && setAuthors((prev) => prev.filter((x) => x.id !== a.id))}
            />
          ))}
        </div>
      )}
      {authors.length > 0 && (
        <div>
          <h3 className="mb-1 text-base font-semibold text-slate-900">Contributor roles (CRediT)</h3>
          <p className="mb-3 text-sm text-slate-500">Tick what each author did. Aquarius writes the contribution statement and tags the roles in the XML.</p>
          <CreditMatrix authors={authors} onToggle={toggleRole} />
        </div>
      )}
    </div>
  );
}
