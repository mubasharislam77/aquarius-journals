import Link from "next/link";
import { ArrowRightLeft, FilePlus2, FileUp, Download, MessageSquare, Rocket, UserCheck, CalendarClock, UserPlus, Users, type LucideIcon } from "lucide-react";
import type { ActivityDTO } from "@/lib/types";
import { relativeTime } from "@/components/ui/status";
import { describeActivity } from "@/components/activity/describe";

const ICONS: Record<string, [LucideIcon, string]> = {
  "article.created": [FilePlus2, "bg-slate-100 text-slate-600"],
  status: [ArrowRightLeft, "bg-aqua-50 text-aqua-700"],
  publish: [Rocket, "bg-emerald-50 text-emerald-700"],
  assign: [UserCheck, "bg-violet-50 text-violet-700"],
  due: [CalendarClock, "bg-amber-50 text-amber-800"],
  import: [FileUp, "bg-sky-50 text-sky-700"],
  export: [Download, "bg-sky-50 text-sky-700"],
  comment: [MessageSquare, "bg-slate-100 text-slate-600"],
  "invite.created": [UserPlus, "bg-violet-50 text-violet-700"],
  "invite.accepted": [Users, "bg-emerald-50 text-emerald-700"],
};

export function ActivityList({ items, withTitle = false, empty = "Nothing has happened yet." }: { items: ActivityDTO[]; withTitle?: boolean; empty?: string }) {
  if (!items.length) return <p className="rounded-xl border border-dashed border-slate-200 px-3 py-6 text-center text-xs text-slate-400">{empty}</p>;
  return (
    <ol className="relative space-y-3.5 before:absolute before:top-2 before:bottom-2 before:left-[13px] before:w-px before:bg-slate-200">
      {items.map((a) => {
        const [Icon, tint] = ICONS[a.kind] ?? [Users, "bg-slate-100 text-slate-600"];
        return (
          <li key={a.id} className="relative flex gap-3">
            <span className={`relative grid size-7 shrink-0 place-items-center rounded-full ring-4 ring-white ${tint}`}>
              <Icon className="size-3.5" />
            </span>
            <div className="min-w-0 pt-0.5 text-[13px] leading-snug text-slate-600">
              <span className="font-medium text-slate-900">{a.actor}</span> {describeActivity(a, withTitle)}
              {withTitle && a.articleId && (
                <Link href={`/articles/${a.articleId}/details`} className="ml-1 text-aqua-700 hover:underline">
                  Open
                </Link>
              )}
              <div className="mt-0.5 text-[11px] text-slate-400">{relativeTime(a.createdAt)}</div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
