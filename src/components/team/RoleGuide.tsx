import { ShieldCheck } from "lucide-react";
import { MEMBER_ROLES, type MemberRole } from "@/lib/types";
import { ROLE_HINTS } from "@/lib/permissions";
import { Card } from "@/components/ui/primitives";
import { RoleChip } from "@/components/team/Avatar";

export function RoleGuide({ current }: { current: MemberRole }) {
  return (
    <Card className="p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <ShieldCheck className="size-4 text-aqua-600" /> What each role can do
      </h2>
      <ul className="mt-3 space-y-2.5">
        {(Object.keys(MEMBER_ROLES) as MemberRole[]).map((r) => (
          <li key={r} className={`rounded-xl px-3 py-2.5 ${r === current ? "bg-aqua-50 ring-1 ring-aqua-200" : ""}`}>
            <div className="flex items-center gap-2">
              <RoleChip role={r} />
              {r === current && <span className="text-[11px] font-medium text-aqua-700">Your role</span>}
            </div>
            <p className="mt-1 text-xs text-slate-500">{ROLE_HINTS[r]}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
