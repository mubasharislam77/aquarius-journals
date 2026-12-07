export const TOKEN_RE = /⟦(m|fn):([A-Za-z0-9_-]{1,40})⟧/g;
export const ONLY_MATH_TOKEN = /^\s*⟦m:([A-Za-z0-9_-]{1,40})⟧\s*$/;

export const mathToken = (id: string) => `⟦m:${id}⟧`;
export const fnToken = (id: string) => `⟦fn:${id}⟧`;

let seq = 0;
export function shortId(prefix: string) {
  seq = (seq + 1) % 1_000_000;
  return `${prefix}${Date.now().toString(36).slice(-5)}${seq.toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}

export function footnoteOrder(htmlParts: string[]) {
  const order: string[] = [];
  for (const html of htmlParts) {
    for (const m of html.matchAll(TOKEN_RE)) if (m[1] === "fn" && !order.includes(m[2])) order.push(m[2]);
  }
  return order;
}

export function replaceTokens(html: string, fn: (kind: "m" | "fn", id: string) => string) {
  return html.replace(TOKEN_RE, (_, kind: "m" | "fn", id: string) => fn(kind, id));
}
