"use client";

import { useState, type KeyboardEvent } from "react";
import clsx from "clsx";
import { renderTokens, type TokenContext } from "@/components/article/TokenHtml";
import { serializeEditable } from "@/components/article/editor/serialize";

export function EditableBlock({
  id,
  html,
  ctx,
  className,
  placeholder,
  onChange,
  onEnter,
  onBackspaceEmpty,
  onSlash,
  onToken,
}: {
  id: string;
  html: string;
  ctx: TokenContext;
  className?: string;
  placeholder?: string;
  onChange: (html: string) => void;
  onEnter?: () => void;
  onBackspaceEmpty?: () => void;
  onSlash?: (anchor: HTMLElement) => void;
  onToken?: (kind: "m" | "fn", id: string) => void;
}) {
  const [initial] = useState(() => renderTokens(html, ctx));
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const empty = !e.currentTarget.textContent?.length && !e.currentTarget.querySelector("[data-eq],[data-fn]");
    if (e.key === "Enter" && !e.shiftKey && onEnter) {
      e.preventDefault();
      onEnter();
    } else if (e.key === "Backspace" && onBackspaceEmpty && empty) {
      e.preventDefault();
      onBackspaceEmpty();
    } else if (e.key === "/" && onSlash && empty) {
      e.preventDefault();
      onSlash(e.currentTarget);
    } else if ((e.metaKey || e.ctrlKey) && ["b", "i"].includes(e.key.toLowerCase())) {
      e.preventDefault();
      document.execCommand(e.key.toLowerCase() === "b" ? "bold" : "italic");
    }
  };
  return (
    <div
      id={`block-${id}`}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      data-placeholder={placeholder}
      className={clsx("aq-editable aq-prose", className)}
      onInput={(e) => onChange(serializeEditable(e.currentTarget))}
      onKeyDown={onKeyDown}
      onClick={(e) => {
        const token = (e.target as HTMLElement).closest<HTMLElement>("[data-eq],[data-fn]");
        if (token && onToken) onToken(token.dataset.eq ? "m" : "fn", (token.dataset.eq ?? token.dataset.fn)!);
      }}
      onPaste={(e) => {
        e.preventDefault();
        document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
      }}
      dangerouslySetInnerHTML={{ __html: initial }}
    />
  );
}

export function focusBlock(id: string, atEnd = false) {
  requestAnimationFrame(() => {
    const el = document.getElementById(`block-${id}`);
    if (!el) return;
    el.focus();
    if (atEnd) {
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
  });
}
