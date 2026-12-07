"use client";

import { useCallback, useState } from "react";
import { ClipboardPaste, Plus, Search } from "lucide-react";
import { saveReferences } from "@/app/actions/articles";
import { CITATION_STYLES, type CitationStyle, type Reference } from "@/lib/types";
import { emptyReference, parseReferenceList } from "@/lib/references/parse";
import { Button, Card, EmptyState, inputClass } from "@/components/ui/primitives";
import { SaveIndicator, useAutosave } from "@/components/article/autosave";
import { RefRow } from "@/components/article/ReferenceRow";
import { matchesFilter, ReferenceSummary, type RefFilter } from "@/components/article/ReferenceSummary";
import { useReferenceCheck } from "@/components/article/useReferenceCheck";

export function ReferencesEditor({ articleId, initial, journalStyle }: { articleId: string; initial: Reference[]; journalStyle: CitationStyle }) {
  const [refs, setRefs] = useState(initial);
  const [style, setStyle] = useState<CitationStyle>(journalStyle);
  const [open, setOpen] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [pasting, setPasting] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const save = useCallback((r: Reference[]) => saveReferences(articleId, r), [articleId]);
  const { status, error } = useAutosave(refs, save);

  const [filter, setFilter] = useState<RefFilter>(null);
  const check = useReferenceCheck(articleId, refs, status);
  const visible = refs
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => (!query || `${r.raw} ${r.title} ${r.authors.join(" ")}`.toLowerCase().includes(query.toLowerCase())) && matchesFilter(filter, check.issuesFor(r.id)));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setPasting((p) => !p)}>
            <ClipboardPaste className="size-4" /> Paste references
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              const r = emptyReference();
              setRefs((prev) => [...prev, r]);
              setOpen(r.id);
            }}
          >
            <Plus className="size-4" /> Add one
          </Button>
        </div>
        <div className="flex items-center gap-3">
          <select value={style} onChange={(e) => setStyle(e.target.value as CitationStyle)} className={`${inputClass} w-auto py-2`} title="Preview style">
            {Object.entries(CITATION_STYLES).map(([k, v]) => (
              <option key={k} value={k}>
                Preview: {v}
              </option>
            ))}
          </select>
          <SaveIndicator status={status} error={error} />
        </div>
      </div>

      {pasting && (
        <Card className="p-4 aq-fade-up">
          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            rows={8}
            placeholder="Paste one reference per line. Aquarius reads authors, year, title, journal, volume, pages and DOI."
            className={`${inputClass} font-mono text-xs`}
          />
          <div className="mt-3 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setPasting(false)}>
              Cancel
            </Button>
            <Button
              disabled={!pasteText.trim()}
              onClick={() => {
                setRefs((prev) => [...prev, ...parseReferenceList(pasteText)]);
                setPasteText("");
                setPasting(false);
              }}
            >
              Add {parseReferenceList(pasteText).length || ""} references
            </Button>
          </div>
        </Card>
      )}

      {refs.length === 0 ? (
        <EmptyState icon={<ClipboardPaste className="size-6" />} title="No references yet" description="Paste the reference list, or apply an imported manuscript that has a References section." />
      ) : (
        <>
          <ReferenceSummary
            articleId={articleId}
            total={refs.length}
            attention={check.attention}
            counts={check.counts}
            citedChecked={check.citedChecked}
            filter={filter}
            onFilter={setFilter}
            style={style}
            ready={status === "saved"}
          />
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="text-slate-500">
              {visible.length === refs.length ? `${refs.length} references` : `Showing ${visible.length} of ${refs.length}`}
              {filter && (
                <button type="button" onClick={() => setFilter(null)} className="ml-2 font-medium text-aqua-700 hover:text-aqua-900">
                  Clear filter
                </button>
              )}
            </span>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search references" className={`${inputClass} py-2 pl-9`} />
            </div>
          </div>
          <ol className="space-y-2">
            {visible.map(({ r, i }) => (
              <RefRow
                key={r.id}
                item={r}
                index={i}
                style={style}
                open={open === r.id}
                issues={check.issuesFor(r.id)}
                onToggle={() => setOpen(open === r.id ? null : r.id)}
                onChange={(p) => setRefs((prev) => prev.map((x) => (x.id === r.id ? { ...x, ...p } : x)))}
                onRemove={() => setRefs((prev) => prev.filter((x) => x.id !== r.id))}
              />
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
