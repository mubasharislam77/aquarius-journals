import type { BlockRole } from "@/lib/types";

export const ROLE_META: Record<BlockRole, { label: string; key: string; dot: string; chip: string; bar: string; group: "front" | "body" | "back" | "other" }> = {
  title: { label: "Title", key: "t", dot: "bg-indigo-500", chip: "bg-indigo-50 text-indigo-700 ring-indigo-200", bar: "bg-indigo-500", group: "front" },
  author: { label: "Authors", key: "a", dot: "bg-violet-500", chip: "bg-violet-50 text-violet-700 ring-violet-200", bar: "bg-violet-500", group: "front" },
  affiliation: { label: "Affiliation", key: "f", dot: "bg-fuchsia-500", chip: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200", bar: "bg-fuchsia-500", group: "front" },
  abstract: { label: "Abstract", key: "b", dot: "bg-sky-500", chip: "bg-sky-50 text-sky-700 ring-sky-200", bar: "bg-sky-500", group: "front" },
  keywords: { label: "Keywords", key: "k", dot: "bg-cyan-500", chip: "bg-cyan-50 text-cyan-800 ring-cyan-200", bar: "bg-cyan-500", group: "front" },
  heading: { label: "Heading", key: "h", dot: "bg-slate-800", chip: "bg-slate-800 text-white ring-slate-800", bar: "bg-slate-800", group: "body" },
  paragraph: { label: "Paragraph", key: "p", dot: "bg-slate-300", chip: "bg-slate-50 text-slate-600 ring-slate-200", bar: "bg-slate-200", group: "body" },
  list: { label: "List", key: "l", dot: "bg-slate-400", chip: "bg-slate-50 text-slate-700 ring-slate-300", bar: "bg-slate-400", group: "body" },
  table: { label: "Table", key: "g", dot: "bg-emerald-500", chip: "bg-emerald-50 text-emerald-700 ring-emerald-200", bar: "bg-emerald-500", group: "body" },
  image: { label: "Figure", key: "i", dot: "bg-teal-500", chip: "bg-teal-50 text-teal-700 ring-teal-200", bar: "bg-teal-500", group: "body" },
  caption: { label: "Caption", key: "c", dot: "bg-lime-500", chip: "bg-lime-50 text-lime-800 ring-lime-200", bar: "bg-lime-500", group: "body" },
  equation: { label: "Equation", key: "e", dot: "bg-blue-500", chip: "bg-blue-50 text-blue-700 ring-blue-200", bar: "bg-blue-500", group: "body" },
  declaration: { label: "Declaration", key: "d", dot: "bg-orange-500", chip: "bg-orange-50 text-orange-800 ring-orange-200", bar: "bg-orange-500", group: "back" },
  reference: { label: "Reference", key: "r", dot: "bg-amber-500", chip: "bg-amber-50 text-amber-800 ring-amber-200", bar: "bg-amber-500", group: "back" },
  ignore: { label: "Ignore", key: "x", dot: "bg-rose-300", chip: "bg-rose-50 text-rose-600 ring-rose-200", bar: "bg-rose-200", group: "other" },
};

export const ROLE_BY_KEY = Object.fromEntries(Object.entries(ROLE_META).map(([role, m]) => [m.key, role as BlockRole]));
