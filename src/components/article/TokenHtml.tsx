import type { Equation, Footnote } from "@/lib/types";
import { footnoteOrder, replaceTokens } from "@/lib/tokens";

export type TokenContext = { equations: Equation[]; footnotes: Footnote[]; order: string[] };

export function tokenContext(equations: Equation[], footnotes: Footnote[], htmlParts: string[]): TokenContext {
  return { equations, footnotes, order: footnoteOrder(htmlParts) };
}

export function renderTokens(html: string, ctx: TokenContext) {
  return replaceTokens(html, (kind, id) => {
    if (kind === "m") {
      const eq = ctx.equations.find((e) => e.id === id);
      return eq ? `<span class="aq-math" data-eq="${id}" contenteditable="false">${eq.mathml}</span>` : `<span class="aq-missing" contenteditable="false">[missing equation]</span>`;
    }
    const n = ctx.order.indexOf(id) + 1;
    const note = ctx.footnotes.find((f) => f.id === id);
    const title = note ? note.html.replace(/<[^>]+>/g, "").replace(/"/g, "&quot;") : "Missing footnote";
    return `<sup class="aq-fn" data-fn="${id}" contenteditable="false" title="${title}">${n || "?"}</sup>`;
  });
}

export function TokenHtml({ html, ctx, className }: { html: string; ctx: TokenContext; className?: string }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: renderTokens(html, ctx) }} />;
}
