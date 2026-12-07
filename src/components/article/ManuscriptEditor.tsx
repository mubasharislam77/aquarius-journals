"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { Heading, ListTree, Pilcrow, Plus, Sigma, StickyNote } from "lucide-react";
import type { BodyBlock, Equation, Footnote } from "@/lib/types";
import { Card, EmptyState } from "@/components/ui/primitives";
import { SaveIndicator } from "@/components/article/autosave";
import { EditableBlock } from "@/components/article/EditableBlock";
import { tokenContext } from "@/components/article/TokenHtml";
import { BlockTools, FormatBar } from "@/components/article/editor/Toolbar";
import { EquationDialog } from "@/components/article/editor/EquationDialog";
import { SlashMenu, type SlashChoice } from "@/components/article/editor/SlashMenu";
import { TableEditor, emptyTable } from "@/components/article/editor/TableEditor";
import { FigureBlock } from "@/components/article/editor/FigureBlock";
import { FootnotesPanel } from "@/components/article/editor/FootnotesPanel";
import { newBlock, useManuscript } from "@/components/article/editor/useManuscript";
import { useViewPrefs } from "@/components/article/editor/useViewPrefs";
import { ViewMenu } from "@/components/article/editor/ViewMenu";
import { RenumberDialog } from "@/components/article/editor/RenumberDialog";
import { UndoToast } from "@/components/article/editor/UndoToast";

type Props = { articleId: string; initial: BodyBlock[]; equations: Equation[]; footnotes: Footnote[] };

export function ManuscriptEditor({ articleId, initial, equations: initialEquations, footnotes: initialFootnotes }: Props) {
  const m = useManuscript(articleId, { body: initial, equations: initialEquations, footnotes: initialFootnotes });
  const [source, setSource] = useState<string | null>(null);
  const [slash, setSlash] = useState<{ index: number; anchor: HTMLElement } | null>(null);
  const [renumbering, setRenumbering] = useState(false);
  const view = useViewPrefs();
  const ctx = useMemo(() => tokenContext(m.equations, m.footnotes, m.body.map((b) => b.html)), [m.equations, m.footnotes, m.body]);
  const outline = useMemo(() => m.body.filter((b) => b.role === "heading"), [m.body]);
  const wordCount = useMemo(() => m.body.reduce((n, b) => n + (b.text ? b.text.split(/\s+/).length : 0), 0), [m.body]);
  const eqNumbers = useMemo(() => {
    let n = 0;
    return new Map(m.body.filter((b) => b.role === "equation").map((b) => [b.id, ++n]));
  }, [m.body]);

  const pick = (choice: SlashChoice) => {
    if (!slash) return;
    const { index } = slash;
    setSlash(null);
    const b = m.body[index];
    if (choice === "p") m.patch(b.id, { role: "paragraph", level: 0 });
    else if (choice === "h1" || choice === "h2" || choice === "h3") m.patch(b.id, { role: "heading", level: Number(choice[1]) });
    else if (choice === "caption") m.patch(b.id, { role: "caption", level: 0 });
    else if (choice === "ul" || choice === "ol") m.replaceAt(index, newBlock("list", 0, `<${choice}><li><br></li></${choice}>`));
    else if (choice === "table") m.replaceAt(index, newBlock("table", 0, emptyTable()));
    else if (choice === "image") m.replaceAt(index, newBlock("image"));
    else if (choice === "equation") m.openBlockEquation(index, true);
  };

  if (!m.body.length) {
    return (
      <EmptyState
        icon={<Pilcrow className="size-6" />}
        title="The manuscript body is empty"
        description="Import and apply a manuscript, or start writing here."
        action={
          <button onClick={() => m.insertAfter(-1, newBlock("heading", 1))} className="rounded-xl bg-aqua-600 px-4 py-2 text-sm font-medium text-white">
            Start writing
          </button>
        }
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="hidden xl:block">
        <div className="sticky top-[4.5rem] max-h-[calc(100vh-6rem)] space-y-6 overflow-y-auto pb-6">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <ListTree className="size-3.5" /> Outline
            </div>
            <nav className="space-y-0.5 text-[13px]">
              {outline.map((h) => (
                <a key={h.id} href={`#block-${h.id}`} className="block truncate rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900" style={{ paddingLeft: `${(h.level || 1) * 10}px` }}>
                  {h.text || "Untitled section"}
                </a>
              ))}
              {!outline.length && <p className="px-2 text-xs text-slate-400">No headings yet.</p>}
            </nav>
            <p className="mt-3 px-2 text-xs text-slate-400">
              {wordCount.toLocaleString()} words · {eqNumbers.size} display equations
            </p>
          </div>
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <StickyNote className="size-3.5" /> Footnotes
            </div>
            <FootnotesPanel notes={m.footnotes} order={m.order} focusId={m.focusFn} onChange={m.editFootnote} onRemove={m.removeFootnote} />
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <div className="sticky top-[7.6rem] z-20 mb-4 flex flex-wrap items-center justify-between gap-2 lg:top-[4.5rem]">
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
            <FormatBar onEquation={m.openInlineEquation} onFootnote={m.addFootnote} />
            <ViewMenu view={view} onRenumber={() => setRenumbering(true)} />
          </div>
          <span className="hidden text-xs text-slate-400 lg:inline">
            Type <kbd className="rounded bg-white px-1 ring-1 ring-slate-200">/</kbd> in an empty line to insert
          </span>
          <SaveIndicator status={m.autosave.status} error={m.autosave.error} />
        </div>
        <Card className="px-4 py-6 sm:px-10 sm:py-10 2xl:mr-40 2xl:px-14">
          <div className={clsx("mx-auto space-y-3 text-[17px] text-slate-800", view.prefs.font === "sans" ? "font-sans" : "font-serif")} style={view.style}>
            {m.body.map((b, i) => {
              const tools = (extra?: { onToggleSource?: () => void; showingSource?: boolean }) => (
                <BlockTools block={b} onRole={(role, level) => m.patch(b.id, { role, level: level ?? 0 })} onMove={(d) => m.move(i, d)} onRemove={() => m.remove(i)} onInsert={() => m.insertAfter(i)} {...extra} />
              );
              if (b.role === "image") {
                return (
                  <figure key={b.id} id={`block-${b.id}`} className="group relative my-6 rounded-xl bg-slate-50 p-4 text-center ring-1 ring-slate-200">
                    {tools()}
                    <FigureBlock articleId={articleId} assetId={b.assetId} onAsset={(assetId) => m.patch(b.id, { assetId })} />
                  </figure>
                );
              }
              if (b.role === "equation") {
                const id = b.html.match(/⟦m:([^⟧]+)⟧/)?.[1] ?? "";
                const eq = m.equations.find((e) => e.id === id);
                return (
                  <div key={b.id} id={`block-${b.id}`} className="group relative">
                    {tools()}
                    <button onClick={() => m.editEquation(id)} className="flex w-full items-center gap-4 rounded-xl px-3 py-3 text-left transition hover:bg-aqua-50/60 hover:ring-1 hover:ring-aqua-200" title="Edit equation">
                      <span className="flex-1 overflow-x-auto text-center text-lg">{eq?.mathml ? <span dangerouslySetInnerHTML={{ __html: eq.mathml }} /> : <span className="font-sans text-sm text-rose-600">Missing equation</span>}</span>
                      <span className="font-sans text-sm text-slate-400">({eqNumbers.get(b.id)})</span>
                    </button>
                  </div>
                );
              }
              if (b.role === "table") {
                const editing = source === b.id;
                return (
                  <div key={b.id} id={`block-${b.id}`} className="group relative">
                    {tools({ onToggleSource: () => setSource(editing ? null : b.id), showingSource: editing })}
                    {editing ? (
                      <textarea value={b.html} onChange={(e) => m.patch(b.id, { html: e.target.value })} rows={8} className="w-full rounded-xl bg-slate-900 p-3 font-mono text-xs text-aqua-100" />
                    ) : (
                      <TableEditor key={`${b.id}-${source}-${m.version}`} html={b.html} onChange={(html) => m.patch(b.id, { html })} />
                    )}
                  </div>
                );
              }
              const isHeading = b.role === "heading";
              return (
                <div key={b.id} className="group relative">
                  {tools()}
                  <EditableBlock
                    key={`${b.id}-${b.role === "list" ? "list" : "text"}-${m.version}`}
                    id={b.id}
                    html={b.html}
                    ctx={ctx}
                    placeholder={isHeading ? "Section heading" : b.role === "caption" ? "Figure 1: caption" : b.role === "list" ? "" : "Write, or type / for blocks…"}
                    className={clsx(
                      "-mx-1 rounded-md px-1 transition focus:bg-aqua-50/40",
                      isHeading && b.level <= 1 && "mt-8 font-sans text-2xl font-semibold tracking-tight text-slate-900",
                      isHeading && b.level === 2 && "mt-6 font-sans text-xl font-semibold text-slate-900",
                      isHeading && b.level >= 3 && "mt-4 font-sans text-lg font-semibold italic text-slate-800",
                      b.role === "caption" && "font-sans text-sm text-slate-500",
                    )}
                    onChange={(html) => m.patch(b.id, { html })}
                    onEnter={b.role === "list" ? undefined : () => m.insertAfter(i)}
                    onBackspaceEmpty={() => m.remove(i, true)}
                    onSlash={b.role === "list" ? undefined : (anchor) => setSlash({ index: i, anchor })}
                    onToken={(kind, id) => (kind === "m" ? m.editEquation(id) : m.setFocusFn(id))}
                  />
                </div>
              );
            })}
            <div className="flex flex-wrap gap-4 pt-6 font-sans text-sm text-slate-400">
              <button onClick={() => m.insertAfter(m.body.length - 1)} className="inline-flex items-center gap-2 hover:text-aqua-700">
                <Plus className="size-4" /> Paragraph
              </button>
              <button onClick={() => m.insertAfter(m.body.length - 1, newBlock("heading", 1))} className="inline-flex items-center gap-2 hover:text-aqua-700">
                <Heading className="size-4" /> Section
              </button>
              <button onClick={() => m.openBlockEquation(m.body.length - 1, false)} className="inline-flex items-center gap-2 hover:text-aqua-700">
                <Sigma className="size-4" /> Equation
              </button>
            </div>
          </div>
        </Card>
        <section className="mt-6 xl:hidden">
          <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">
            <StickyNote className="size-3.5" /> Footnotes
          </h3>
          <FootnotesPanel notes={m.footnotes} order={m.order} focusId={m.focusFn} onChange={m.editFootnote} onRemove={m.removeFootnote} />
        </section>
      </div>
      {renumbering && (
        <RenumberDialog
          body={m.body}
          onClose={() => setRenumbering(false)}
          onApply={(next, label) => {
            m.replaceBody(next, label);
            setRenumbering(false);
          }}
        />
      )}
      {m.undoable && <UndoToast label={m.undoable.label} onUndo={m.undo} onDismiss={m.dismissUndo} />}
      {slash && <SlashMenu anchor={slash.anchor} onPick={pick} onClose={() => setSlash(null)} />}
      {m.dialog && (
        <EquationDialog
          initial={m.dialog.draft}
          onSave={m.saveEquation}
          onRemove={m.dialog.target.kind === "edit" ? () => m.removeEquation(m.dialog!.draft.id) : undefined}
          onClose={() => m.setDialog(null)}
        />
      )}
    </div>
  );
}
