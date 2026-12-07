"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { saveBody } from "@/app/actions/articles";
import type { BodyBlock, BodyRole, Equation, Footnote } from "@/lib/types";
import { blockId } from "@/lib/import/blocks";
import { footnoteOrder, mathToken, shortId } from "@/lib/tokens";
import { useAutosave } from "@/components/article/autosave";
import { focusBlock } from "@/components/article/EditableBlock";
import { insertAtCaret, serializeEditable } from "@/components/article/editor/serialize";
import type { EquationDraft } from "@/components/article/editor/EquationDialog";

const textOf = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/⟦[^⟧]*⟧/g, " ").replace(/\s+/g, " ").trim();
export const newBlock = (role: BodyRole = "paragraph", level = 0, html = ""): BodyBlock => ({ id: blockId(), role, level, html, text: textOf(html) });

export type DialogState = { draft: EquationDraft; target: { kind: "inline" } | { kind: "block"; index: number; replace: boolean } | { kind: "edit" } } | null;

export function useManuscript(articleId: string, initial: { body: BodyBlock[]; equations: Equation[]; footnotes: Footnote[] }) {
  const [body, setBody] = useState(initial.body);
  const [equations, setEquations] = useState<Equation[]>(initial.equations);
  const [footnotes, setFootnotes] = useState<Footnote[]>(initial.footnotes);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [focusFn, setFocusFn] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [undoable, setUndoable] = useState<{ label: string; body: BodyBlock[] } | null>(null);

  const doc = useMemo(() => ({ body, equations, footnotes }), [body, equations, footnotes]);
  const save = useCallback((d: typeof doc) => saveBody(articleId, d.body, { equations: d.equations.map(({ id, latex, display }) => ({ id, latex, display })), footnotes: d.footnotes }), [articleId]);
  const autosave = useAutosave(doc, save, 1200);
  const order = useMemo(() => footnoteOrder(body.map((b) => b.html)), [body]);

  useEffect(() => {
    document.querySelectorAll<HTMLElement>(".aq-fn[data-fn]").forEach((el) => {
      const n = order.indexOf(el.dataset.fn!) + 1;
      if (el.textContent !== String(n || "?")) el.textContent = String(n || "?");
    });
  }, [order]);

  const patch = useCallback((id: string, p: Partial<BodyBlock>) => setBody((prev) => prev.map((b) => (b.id === id ? { ...b, ...p, ...(p.html !== undefined ? { text: textOf(p.html) } : {}) } : b))), []);
  const syncHost = (node: Element | null) => {
    const host = node?.closest<HTMLElement>(".aq-editable[id^='block-']");
    if (host) patch(host.id.slice(6), { html: serializeEditable(host) });
  };
  const replaceBody = (next: BodyBlock[], label: string) => {
    setUndoable({ label, body });
    setBody(next.map((b) => ({ ...b, text: textOf(b.html) })));
    setVersion((v) => v + 1);
  };
  const undo = () => {
    if (!undoable) return;
    setBody(undoable.body);
    setUndoable(null);
    setVersion((v) => v + 1);
  };
  const insertAfter = (index: number, block = newBlock()) => {
    setBody((prev) => [...prev.slice(0, index + 1), block, ...prev.slice(index + 1)]);
    focusBlock(block.id);
  };
  const replaceAt = (index: number, block: BodyBlock) => {
    setBody((prev) => prev.map((b, i) => (i === index ? block : b)));
    focusBlock(block.id);
  };
  const remove = (index: number, focusPrev = false) => {
    const prev = body[index - 1];
    setBody((all) => all.filter((_, i) => i !== index));
    if (focusPrev && prev) focusBlock(prev.id, true);
  };
  const move = (index: number, dir: -1 | 1) =>
    setBody((prev) => {
      if (index + dir < 0 || index + dir >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[index + dir]] = [next[index + dir], next[index]];
      return next;
    });

  const draft = (display: boolean): EquationDraft => ({ id: shortId("eq"), latex: "", display, mathml: "" });
  const openInlineEquation = () => setDialog({ draft: draft(false), target: { kind: "inline" } });
  const openBlockEquation = (index: number, replace: boolean) => setDialog({ draft: draft(true), target: { kind: "block", index, replace } });
  const editEquation = (id: string) => {
    const eq = equations.find((e) => e.id === id);
    if (eq) setDialog({ draft: { ...eq }, target: { kind: "edit" } });
  };

  const saveEquation = (eq: EquationDraft) => {
    if (!dialog) return;
    const { target } = dialog;
    setEquations((prev) => [...prev.filter((e) => e.id !== eq.id), eq]);
    if (target.kind === "inline") {
      insertAtCaret(`<span class="aq-math" data-eq="${eq.id}" contenteditable="false">${eq.mathml}</span>&#8203;`);
    } else if (target.kind === "block") {
      const block = newBlock("equation", 0, mathToken(eq.id));
      if (target.replace) replaceAt(target.index, block);
      else insertAfter(target.index, block);
    } else {
      document.querySelectorAll<HTMLElement>(`.aq-editable [data-eq="${eq.id}"]`).forEach((n) => (n.innerHTML = eq.mathml));
    }
    setDialog(null);
  };

  const removeEquation = (id: string) => {
    const blockIndex = body.findIndex((b) => b.role === "equation" && b.html.includes(id));
    if (blockIndex >= 0) remove(blockIndex);
    else
      document.querySelectorAll(`[data-eq="${id}"]`).forEach((n) => {
        const host = n.closest(".aq-editable");
        n.remove();
        syncHost(host);
      });
    setEquations((prev) => prev.filter((e) => e.id !== id));
    setDialog(null);
  };

  const addFootnote = () => {
    const id = shortId("fn");
    setFootnotes((prev) => [...prev, { id, html: "" }]);
    insertAtCaret(`<sup class="aq-fn" data-fn="${id}" contenteditable="false">•</sup>&#8203;`);
    setFocusFn(id);
  };
  const editFootnote = (id: string, html: string) => setFootnotes((prev) => prev.map((f) => (f.id === id ? { ...f, html } : f)));
  const removeFootnote = (id: string) => {
    document.querySelectorAll(`[data-fn="${id}"]`).forEach((n) => {
      const host = n.closest(".aq-editable");
      n.remove();
      syncHost(host);
    });
    setFootnotes((prev) => prev.filter((f) => f.id !== id));
  };

  return {
    body, equations, footnotes, order, dialog, focusFn, autosave, version, undoable,
    replaceBody, undo, dismissUndo: () => setUndoable(null), setDialog, setFocusFn, patch, insertAfter, replaceAt, remove, move,
    openInlineEquation, openBlockEquation, editEquation, saveEquation, removeEquation,
    addFootnote, editFootnote, removeFootnote,
  };
}
