import type { DeclarationKind, Declarations, Reference } from "@/lib/types";
import { emptyReference, extractDoi, parseReference } from "@/lib/references/parse";
import { declarationKind } from "@/lib/import/detect";
import { attr, child, children, find, findAll, tagOf, textOf, type XNode } from "@/lib/import/jats-xml";

const cut = (s: string, max: number) => s.slice(0, max).trim();

function personName(n: XNode) {
  const tag = tagOf(n);
  if (tag === "name") {
    const surname = textOf(child(n, "surname"));
    const given = textOf(child(n, "given-names"));
    return given ? `${surname}, ${given}` : surname;
  }
  return textOf(n);
}

function citationAuthors(cite: XNode) {
  const groups = children(cite, "person-group");
  const group = groups.find((g) => (attr(g, "person-group-type") || "author") === "author");
  const holder = group ?? cite;
  return [...children(holder, "name"), ...children(holder, "string-name"), ...children(holder, "collab")]
    .map(personName)
    .filter(Boolean)
    .map((a) => cut(a, 200))
    .slice(0, 100);
}

function structured(cite: XNode): Partial<Reference> | null {
  const title = textOf(child(cite, "article-title") ?? child(cite, "chapter-title") ?? child(cite, "data-title") ?? child(cite, "part-title"));
  const source = textOf(child(cite, "source"));
  if (!title && !source) return null;
  const fpage = textOf(child(cite, "fpage"));
  const lpage = textOf(child(cite, "lpage"));
  const doiNode = children(cite, "pub-id").find((p) => attr(p, "pub-id-type") === "doi");
  const link = child(cite, "ext-link") ?? child(cite, "uri");
  const url = link ? attr(link, "xlink:href") || textOf(link) : "";
  return {
    authors: citationAuthors(cite),
    title: cut(title, 1500),
    source: cut(source, 600),
    year: cut(textOf(child(cite, "year")), 12),
    volume: cut(textOf(child(cite, "volume")), 30),
    issue: cut(textOf(child(cite, "issue")), 30),
    pages: cut(fpage ? [fpage, lpage].filter(Boolean).join("–") : textOf(child(cite, "elocation-id")), 40),
    doi: cut(doiNode ? textOf(doiNode).replace(/^https?:\/\/(dx\.)?doi\.org\//i, "") : "", 300),
    url: /^https?:\/\//i.test(url) && !/doi\.org/i.test(url) ? cut(url, 1000) : "",
  };
}

function rawFrom(s: Partial<Reference>) {
  const authors = (s.authors ?? []).join(", ");
  const tail = [s.volume && `${s.volume}${s.issue ? `(${s.issue})` : ""}`, s.pages].filter(Boolean).join(", ");
  return [authors && `${authors}${s.year ? ` (${s.year})` : ""}`, s.title, [s.source, tail].filter(Boolean).join(", "), s.doi && `https://doi.org/${s.doi}`]
    .filter(Boolean)
    .join(". ");
}

export function readReferences(back: XNode | undefined): Reference[] {
  const refs = findAll(back, "ref");
  return refs.slice(0, 1500).flatMap((ref) => {
    const mixed = find(ref, "mixed-citation");
    const element = find(ref, "element-citation") ?? find(ref, "nlm-citation");
    const fromMixed = mixed ? structured(mixed) : null;
    const fields = (element ? structured(element) : null) ?? fromMixed;
    const raw = cut(mixed ? textOf(mixed) : fields ? rawFrom(fields) : textOf(ref, ["label"]), 4000);
    if (!raw && !fields) return [];
    if (!fields) return [parseReference(raw)];
    const r = { ...emptyReference(raw), ...fields };
    if (!r.doi) r.doi = extractDoi(raw);
    return [r];
  });
}

const FN_TYPES: Record<string, DeclarationKind> = {
  con: "contributions",
  "coi-statement": "conflicts",
  conflict: "conflicts",
  "financial-disclosure": "funding",
  "supported-by": "funding",
  "data-availability": "dataAvailability",
  "ethics-statement": "ethics",
};

const NOTE_TYPES: Record<string, DeclarationKind> = {
  "data-availability": "dataAvailability",
  "data-availability-statement": "dataAvailability",
  "coi-statement": "conflicts",
  "ethics-statement": "ethics",
  "funding-statement": "funding",
  "author-contributions": "contributions",
};

function paragraphs(node: XNode) {
  const ps = findAll(node, "p");
  return (ps.length ? ps.map((p) => textOf(p)) : [textOf(node, ["title", "label"])]).filter(Boolean).join("\n\n");
}

function stripLabel(text: string) {
  return text.replace(/^(.{3,60}?)\s*[:.\-—–]\s+(?=\S)/, (m, label: string) => (declarationKind(label) ? "" : m)).trim();
}

export function readDeclarations(meta: XNode | undefined, back: XNode | undefined, footnoteIds: Set<string>) {
  const out: Partial<Declarations> = {};
  const add = (kind: DeclarationKind | null | undefined, text: string) => {
    const clean = stripLabel(text);
    if (!kind || !clean) return;
    out[kind] = cut([out[kind], clean].filter(Boolean).join("\n\n"), 6000);
  };
  for (const ack of findAll(back, "ack")) add("acknowledgements", paragraphs(ack));
  for (const note of [...children(back, "notes"), ...children(back, "sec")]) {
    const title = textOf(child(note, "title"));
    add(NOTE_TYPES[attr(note, "notes-type") || attr(note, "sec-type")] ?? declarationKind(title), paragraphs(note));
  }
  const fns = [...findAll(back, "fn-group").flatMap((g) => children(g, "fn")), ...findAll(find(meta, "author-notes"), "fn")];
  for (const fn of fns) {
    if (footnoteIds.has(attr(fn, "id"))) continue;
    const text = paragraphs(fn);
    add(FN_TYPES[attr(fn, "fn-type")] ?? declarationKind(text), text);
  }
  if (!out.funding) {
    for (const group of findAll(meta, "funding-group")) {
      const statement = textOf(find(group, "funding-statement"));
      const awards = findAll(group, "award-group").map((a) => [textOf(find(a, "funding-source")), textOf(find(a, "award-id"))].filter(Boolean).join(", "));
      add("funding", statement || awards.filter(Boolean).join("; "));
    }
  }
  return out;
}
