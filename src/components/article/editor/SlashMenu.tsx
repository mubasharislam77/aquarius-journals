"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { Heading1, Heading2, Heading3, Image as ImageIcon, List, ListOrdered, Pilcrow, Quote, Sigma, Table } from "lucide-react";

export type SlashChoice = "p" | "h1" | "h2" | "h3" | "ul" | "ol" | "table" | "image" | "equation" | "caption";

const ITEMS: { key: SlashChoice; label: string; hint: string; icon: typeof Pilcrow }[] = [
  { key: "p", label: "Paragraph", hint: "Plain text", icon: Pilcrow },
  { key: "h1", label: "Heading 1", hint: "Section", icon: Heading1 },
  { key: "h2", label: "Heading 2", hint: "Subsection", icon: Heading2 },
  { key: "h3", label: "Heading 3", hint: "Sub-subsection", icon: Heading3 },
  { key: "ul", label: "Bulleted list", hint: "• items", icon: List },
  { key: "ol", label: "Numbered list", hint: "1. items", icon: ListOrdered },
  { key: "table", label: "Table", hint: "3 × 3 grid", icon: Table },
  { key: "image", label: "Figure", hint: "Upload an image", icon: ImageIcon },
  { key: "equation", label: "Equation", hint: "Display, numbered", icon: Sigma },
  { key: "caption", label: "Caption", hint: "Figure or table caption", icon: Quote },
];

export function SlashMenu({ anchor, onPick, onClose }: { anchor: HTMLElement; onPick: (c: SlashChoice) => void; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const items = ITEMS.filter((i) => i.label.toLowerCase().includes(query.toLowerCase()));
  const rect = anchor.getBoundingClientRect();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + items.length) % Math.max(items.length, 1));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (items[active]) onPick(items[active].key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        if (!query) onClose();
        setQuery((q) => q.slice(0, -1));
      } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setQuery((q) => q + e.key);
        setActive(0);
      }
    };
    window.addEventListener("keydown", onKey, true);
    const close = () => onClose();
    window.addEventListener("mousedown", close);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("mousedown", close);
    };
  }, [items, active, query, onPick, onClose]);

  return (
    <div
      className="fixed z-50 w-64 overflow-hidden rounded-2xl bg-white p-1.5 font-sans shadow-2xl ring-1 ring-slate-200 aq-fade-up"
      style={{ top: Math.min(rect.bottom + 6, window.innerHeight - 360), left: rect.left }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <p className="px-2.5 py-1.5 text-[11px] font-medium text-slate-400">{query ? `Filter: ${query}` : "Insert block — type to filter"}</p>
      {items.map((item, i) => (
        <button
          key={item.key}
          onMouseEnter={() => setActive(i)}
          onClick={() => onPick(item.key)}
          className={clsx("flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left", i === active ? "bg-aqua-50" : "hover:bg-slate-50")}
        >
          <span className="grid size-8 place-items-center rounded-lg bg-white ring-1 ring-slate-200">
            <item.icon className="size-4 text-slate-600" />
          </span>
          <span>
            <span className="block text-sm font-medium text-slate-800">{item.label}</span>
            <span className="block text-[11px] text-slate-400">{item.hint}</span>
          </span>
        </button>
      ))}
      {!items.length && <p className="px-2.5 py-3 text-sm text-slate-400">No match</p>}
    </div>
  );
}
