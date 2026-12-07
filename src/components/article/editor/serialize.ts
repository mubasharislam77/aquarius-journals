import { fnToken, mathToken } from "@/lib/tokens";

export function serializeEditable(el: HTMLElement) {
  const copy = el.cloneNode(true) as HTMLElement;
  copy.querySelectorAll<HTMLElement>("[data-eq]").forEach((n) => n.replaceWith(document.createTextNode(mathToken(n.dataset.eq!))));
  copy.querySelectorAll<HTMLElement>("[data-fn]").forEach((n) => n.replaceWith(document.createTextNode(fnToken(n.dataset.fn!))));
  copy.querySelectorAll(".aq-missing").forEach((n) => n.remove());
  return copy.innerHTML;
}

let saved: Range | null = null;

export function rememberCaret() {
  const sel = window.getSelection();
  if (!sel?.rangeCount) return (saved = null);
  const range = sel.getRangeAt(0);
  const host = (range.startContainer instanceof Element ? range.startContainer : range.startContainer.parentElement)?.closest(".aq-editable");
  saved = host ? range.cloneRange() : null;
  return saved;
}

export function insertAtCaret(html: string) {
  if (!saved) return false;
  const host = (saved.startContainer instanceof Element ? saved.startContainer : saved.startContainer.parentElement)?.closest<HTMLElement>(".aq-editable");
  if (!host) return false;
  host.focus();
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(saved);
  document.execCommand("insertHTML", false, html);
  saved = null;
  return true;
}
