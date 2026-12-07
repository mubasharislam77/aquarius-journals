import { ARTICLE_TYPES, CREDIT_ROLES, type ArticleType, type Author } from "@/lib/types";
import { emptyAuthor } from "@/lib/import/apply";
import { attr, child, children, find, findAll, tagOf, textOf, type XNode } from "@/lib/import/jats-xml";

export type JatsFront = {
  title: string;
  subtitle: string;
  abstract: string;
  keywords: string[];
  authors: Author[];
  doi: string;
  volume: string;
  issue: string;
  fpage: string;
  lpage: string;
  elocationId: string;
  received: string;
  accepted: string;
  published: string;
  license: string;
  articleType: ArticleType | "";
  language: string;
};

const pad = (s: string) => s.trim().padStart(2, "0");

function isoDate(node: XNode | undefined) {
  if (!node) return "";
  const iso = attr(node, "iso-8601-date");
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const [y, m, d] = ["year", "month", "day"].map((t) => textOf(child(node, t)));
  return /^\d{4}$/.test(y) && /^\d{1,2}$/.test(m) && /^\d{1,2}$/.test(d) ? `${y}-${pad(m)}-${pad(d)}` : "";
}

function abstractText(meta: XNode | undefined) {
  const node = children(meta, "abstract").find((a) => !["graphical", "teaser", "toc"].includes(attr(a, "abstract-type")));
  if (!node) return "";
  const secs = children(node, "sec");
  if (secs.length) {
    return secs
      .map((s) => {
        const title = textOf(child(s, "title")).replace(/[:.]$/, "");
        const body = children(s, "p").map((p) => textOf(p)).join(" ");
        return title ? `${title}: ${body}` : body;
      })
      .join("\n\n");
  }
  const ps = children(node, "p");
  return (ps.length ? ps.map((p) => textOf(p)) : [textOf(node, ["title", "label"])]).filter(Boolean).join("\n\n");
}

const normalRole = (s: string) => s.toLowerCase().replace(/[-–—]/g, "-").replace(/\s+/g, " ").trim();
const CREDIT = new Map(CREDIT_ROLES.map((r) => [normalRole(r), r as string]));

function authorsFrom(meta: XNode | undefined) {
  const affs = new Map<string, string>();
  for (const aff of findAll(meta, "aff")) {
    const id = attr(aff, "id");
    const text = textOf(aff, ["label", "sup"]).replace(/^[,;\s]+|[,;\s]+$/g, "");
    if (id && text) affs.set(id, text);
  }
  const corresp = new Map(findAll(meta, "corresp").map((c) => [attr(c, "id"), textOf(find(c, "email"))]));
  const contribs = findAll(meta, "contrib").filter((c) => (attr(c, "contrib-type") || "author") === "author");
  const authors = contribs.flatMap((c): Author[] => {
    const name = child(c, "name") ?? find(c, "name");
    const stringName = child(c, "string-name");
    let given = textOf(child(name, "given-names"));
    let surname = textOf(child(name, "surname"));
    if (!name && stringName) {
      const parts = textOf(stringName).split(" ");
      surname = parts.pop() ?? "";
      given = parts.join(" ");
    }
    if (!surname && !given) {
      const collab = textOf(child(c, "collab"));
      if (!collab) return [];
      surname = collab;
    }
    const xrefs = findAll(c, "xref");
    const affIds = xrefs.filter((x) => attr(x, "ref-type") === "aff").flatMap((x) => attr(x, "rid").split(/\s+/));
    const nested = children(c, "aff").map((a) => textOf(a, ["label", "sup"]));
    const affiliation = [...affIds.map((id) => affs.get(id) ?? ""), ...nested].filter(Boolean).join("; ");
    const correspRef = xrefs.find((x) => attr(x, "ref-type") === "corresp");
    const orcid = children(c, "contrib-id").find((x) => attr(x, "contrib-id-type") === "orcid");
    const credit = children(c, "role")
      .map((r) => CREDIT.get(normalRole(attr(r, "vocab-term") || textOf(r))))
      .filter((r): r is string => !!r);
    return [
      {
        ...emptyAuthor(),
        given: given.slice(0, 120),
        surname: surname.slice(0, 120),
        email: (textOf(find(c, "email")) || (correspRef ? corresp.get(attr(correspRef, "rid")) ?? "" : "")).slice(0, 200),
        orcid: textOf(orcid).replace(/^https?:\/\/orcid\.org\//, "").slice(0, 60),
        affiliation: affiliation.slice(0, 600),
        corresponding: attr(c, "corresp") === "yes" || !!correspRef,
        credit: [...new Set(credit)],
      },
    ];
  });
  if (affs.size === 1 && authors.every((a) => !a.affiliation)) authors.forEach((a) => (a.affiliation = [...affs.values()][0].slice(0, 600)));
  return authors.slice(0, 200);
}

export function readFront(root: XNode): JatsFront {
  const meta = find(child(root, "front"), "article-meta");
  const titleGroup = child(meta, "title-group");
  const kwdGroup = children(meta, "kwd-group");
  const group = kwdGroup.find((g) => attr(g, "kwd-group-type") === "author") ?? kwdGroup[0];
  const dates = [...children(meta, "pub-date")];
  const pub = dates.find((d) => ["pub", "epub", "publication"].includes(attr(d, "date-type") || attr(d, "pub-type"))) ?? dates[0];
  const history = children(child(meta, "history"), "date");
  const historyDate = (type: string) => isoDate(history.find((d) => attr(d, "date-type") === type));
  const license = find(child(meta, "permissions"), "license");
  const type = attr(root, "article-type");
  const lang = attr(root, "xml:lang").toLowerCase();
  const field = (tag: string, max: number) => textOf(child(meta, tag)).slice(0, max);
  return {
    title: textOf(child(titleGroup, "article-title")).slice(0, 1000),
    subtitle: textOf(child(titleGroup, "subtitle")).slice(0, 1000),
    abstract: abstractText(meta).slice(0, 20000),
    keywords: children(group, "kwd").map((k) => textOf(k).slice(0, 120)).filter(Boolean).slice(0, 30),
    authors: authorsFrom(meta),
    doi: textOf(children(meta, "article-id").find((a) => attr(a, "pub-id-type") === "doi")).slice(0, 200),
    volume: field("volume", 20),
    issue: field("issue", 20),
    fpage: field("fpage", 20),
    lpage: field("lpage", 20),
    elocationId: field("elocation-id", 40),
    received: historyDate("received"),
    accepted: historyDate("accepted"),
    published: isoDate(pub),
    license: (attr(license, "xlink:href") || textOf(find(license, "ali:license_ref"))).slice(0, 300),
    articleType: type in ARTICLE_TYPES ? (type as ArticleType) : "",
    language: /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/.test(lang) ? lang : "",
  };
}

export const isArticle = (node: XNode) => tagOf(node) === "article";
