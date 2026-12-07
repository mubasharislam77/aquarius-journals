import { ARTICLE_STATUSES, type ArticleStatus } from "@/lib/types";
import { Badge, type Tone } from "@/components/ui/primitives";

const tone: Record<ArticleStatus, Tone> = {
  draft: "slate",
  production: "aqua",
  copyediting: "amber",
  layout: "blue",
  ready: "violet",
  published: "green",
};

export function StatusBadge({ status }: { status: ArticleStatus }) {
  return (
    <Badge tone={tone[status]} className="shrink-0 whitespace-nowrap">
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {ARTICLE_STATUSES[status]}
    </Badge>
  );
}

export function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} d ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
