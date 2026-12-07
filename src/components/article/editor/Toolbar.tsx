"use client";

import clsx from "clsx";
import { ArrowDown, ArrowUp, Bold, Code2, Italic, Link2, Pilcrow, Plus, RemoveFormatting, Sigma, Subscript, Superscript, Trash2 } from "lucide-react";
import type { BodyBlock, BodyRole } from "@/lib/types";
import { rememberCaret } from "@/components/article/editor/serialize";

export function FormatBar({ onEquation, onFootnote }: { onEquation: () => void; onFootnote: () => void }) {
  const cmd = (name: string, value?: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    document.execCommand(name, false, value);
  };
  const items = [
    { icon: Bold, name: "bold", label: "Bold (Ctrl+B)" },
    { icon: Italic, name: "italic", label: "Italic (Ctrl+I)" },
    { icon: Superscript, name: "superscript", label: "Superscript" },
    { icon: Subscript, name: "subscript", label: "Subscript" },
    { icon: RemoveFormatting, name: "removeFormat", label: "Clear formatting" },
  ];
  const btn = "grid size-9 shrink-0 place-items-center rounded-lg text-slate-600 sm:size-8 hover:bg-slate-100 hover:text-slate-900";
  return (
    <div className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200 [scrollbar-width:none]">
      {items.map(({ icon: Icon, name, label }) => (
        <button key={name} onMouseDown={cmd(name)} title={label} aria-label={label} className={btn}>
          <Icon className="size-4" />
        </button>
      ))}
      <span className="mx-1 h-5 w-px bg-slate-200" />
      <button
        title="Link"
        aria-label="Link"
        className={btn}
        onMouseDown={(e) => {
          e.preventDefault();
          const range = rememberCaret();
          if (!range || range.collapsed) return window.alert("Select the text to link first.");
          const url = window.prompt("Link address (https://…)", "https://");
          if (!url || !/^(https?:\/\/|mailto:)\S+$/i.test(url)) return;
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(range);
          document.execCommand("createLink", false, url);
        }}
      >
        <Link2 className="size-4" />
      </button>
      <button
        title="Inline equation"
        aria-label="Inline equation"
        className={btn}
        onMouseDown={(e) => {
          e.preventDefault();
          if (!rememberCaret()) return window.alert("Click inside a paragraph first.");
          onEquation();
        }}
      >
        <Sigma className="size-4" />
      </button>
      <button
        title="Footnote at cursor"
        aria-label="Footnote"
        className={clsx(btn, "font-serif text-sm font-semibold")}
        onMouseDown={(e) => {
          e.preventDefault();
          if (!rememberCaret()) return window.alert("Click inside a paragraph first.");
          onFootnote();
        }}
      >
        ¹
      </button>
    </div>
  );
}

export function BlockTools({ block, onRole, onMove, onRemove, onInsert, onToggleSource, showingSource }: {
  block: BodyBlock;
  onRole: (role: BodyRole, level?: number) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  onInsert: () => void;
  onToggleSource?: () => void;
  showingSource?: boolean;
}) {
  const btn = "grid size-7 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-800";
  return (
    <div className="pointer-events-none absolute -top-9 right-0 z-10 flex items-center gap-0.5 rounded-lg bg-white p-0.5 font-sans opacity-0 shadow-md ring-1 ring-slate-200 transition group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 2xl:top-1 2xl:-right-2 2xl:translate-x-full">
      {(block.role === "paragraph" || block.role === "heading" || block.role === "caption") && (
        <>
          <button className={clsx(btn, block.role === "paragraph" && "text-aqua-700")} title="Paragraph" onClick={() => onRole("paragraph")}>
            <Pilcrow className="size-3.5" />
          </button>
          {[1, 2, 3].map((l) => (
            <button key={l} className={clsx(btn, "text-[10px] font-bold", block.role === "heading" && block.level === l && "bg-slate-800 text-white hover:bg-slate-800 hover:text-white")} title={`Heading ${l}`} onClick={() => onRole("heading", l)}>
              H{l}
            </button>
          ))}
        </>
      )}
      {onToggleSource && (
        <button className={clsx(btn, showingSource && "text-aqua-700")} title="Edit HTML" onClick={onToggleSource}>
          <Code2 className="size-3.5" />
        </button>
      )}
      <button className={btn} title="Move up" onClick={() => onMove(-1)}>
        <ArrowUp className="size-3.5" />
      </button>
      <button className={btn} title="Move down" onClick={() => onMove(1)}>
        <ArrowDown className="size-3.5" />
      </button>
      <button className={btn} title="Insert paragraph below" onClick={onInsert}>
        <Plus className="size-3.5" />
      </button>
      <button className={clsx(btn, "hover:bg-rose-50 hover:text-rose-600")} title="Delete block" onClick={onRemove}>
        <Trash2 className="size-3.5" />
      </button>
    </div>
  );
}
