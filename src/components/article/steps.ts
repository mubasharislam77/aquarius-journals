import { BookOpenText, ClipboardCheck, Code2, Download, Eye, FileUp, ListTree, Paperclip, Quote, ScrollText, ShieldCheck, Users } from "lucide-react";

export const STEPS = [
  { slug: "import", label: "Import manuscript", short: "Import", icon: FileUp, group: "Start" },
  { slug: "review", label: "Review structure", short: "Review", icon: ListTree, group: "Start" },
  { slug: "details", label: "Article details", short: "Details", icon: ScrollText, group: "Article" },
  { slug: "authors", label: "Authors & roles", short: "Authors", icon: Users, group: "Article" },
  { slug: "manuscript", label: "Manuscript", short: "Manuscript", icon: BookOpenText, group: "Article" },
  { slug: "references", label: "References", short: "References", icon: Quote, group: "Article" },
  { slug: "declarations", label: "Declarations", short: "Declarations", icon: ShieldCheck, group: "Article" },
  { slug: "supplements", label: "Supplementary files", short: "Files", icon: Paperclip, group: "Article" },
  { slug: "checks", label: "Quality checks", short: "Checks", icon: ClipboardCheck, group: "Publish" },
  { slug: "xml", label: "XML workspace", short: "XML", icon: Code2, group: "Publish" },
  { slug: "preview", label: "Preview galley", short: "Preview", icon: Eye, group: "Publish" },
  { slug: "export", label: "Export files", short: "Export", icon: Download, group: "Publish" },
] as const;

export type StepSlug = (typeof STEPS)[number]["slug"];

export function neighbours(slug: StepSlug) {
  const i = STEPS.findIndex((s) => s.slug === slug);
  return { prev: STEPS[i - 1], next: STEPS[i + 1] };
}
