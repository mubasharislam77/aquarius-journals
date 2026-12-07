import type { ArticleStatus } from "@/lib/types";

export const STAGES: { status: ArticleStatus; dot: string; head: string; hint: string }[] = [
  { status: "draft", dot: "bg-slate-400", head: "from-slate-100", hint: "Waiting for a manuscript" },
  { status: "production", dot: "bg-aqua-500", head: "from-aqua-50", hint: "Structure, details and authors" },
  { status: "copyediting", dot: "bg-amber-500", head: "from-amber-50", hint: "Language, references, declarations" },
  { status: "layout", dot: "bg-sky-500", head: "from-sky-50", hint: "XML, galleys and proofs" },
  { status: "ready", dot: "bg-violet-500", head: "from-violet-50", hint: "Checks passed, awaiting release" },
  { status: "published", dot: "bg-emerald-500", head: "from-emerald-50", hint: "Live" },
];

export function dueState(dueDate: string | null, status: ArticleStatus) {
  if (!dueDate || status === "published") return "none" as const;
  const diff = new Date(dueDate).getTime() - Date.now();
  if (diff < 0) return "overdue" as const;
  if (diff < 3 * 864e5) return "soon" as const;
  return "later" as const;
}

export function formatDue(dueDate: string) {
  return new Date(dueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}
