import type { Metadata } from "next";
import { Suspense } from "react";
import { Activity as ActivityIcon, Lock } from "lucide-react";
import { getTeam, journalActivity } from "@/lib/workflow-data";
import { can } from "@/lib/permissions";
import { Card, PageHeader, PanelSkeleton } from "@/components/ui/primitives";
import { MemberList } from "@/components/team/MemberList";
import { InvitePanel } from "@/components/team/InvitePanel";
import { RoleGuide } from "@/components/team/RoleGuide";
import { ActivityList } from "@/components/activity/ActivityList";

export const metadata: Metadata = { title: "Team" };

async function Team({ params }: { params: PageProps<"/journals/[journalId]/team">["params"] }) {
  const { journalId } = await params;
  const { user, journal, members, invites } = await getTeam(journalId);
  const manage = can(journal.role, "team.manage");
  const activity = await journalActivity(journal.id, 15);
  return (
    <>
      <PageHeader eyebrow="Team" title="People and roles" description="Invite colleagues, give each the role that matches their work, and see what the team has been doing." />
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <MemberList journalId={journal.id} selfId={user.id} members={members} manage={manage} />
        </div>
        <div className="min-w-0 space-y-5 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {manage ? (
            <InvitePanel journalId={journal.id} journalName={journal.name} invites={invites} />
          ) : (
            <p className="flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
              <Lock className="mt-0.5 size-4 shrink-0" /> Only managing editors can invite people or change roles.
            </p>
          )}
          <RoleGuide current={journal.role} />
        </div>
        <Card className="min-w-0 p-4 sm:p-5 lg:col-start-1 lg:row-start-2">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ActivityIcon className="size-4 text-aqua-600" /> Recent activity
          </h2>
          <ActivityList items={activity} withTitle />
        </Card>
      </div>
    </>
  );
}

export default function TeamPage({ params }: PageProps<"/journals/[journalId]/team">) {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">
      <Suspense fallback={<PanelSkeleton />}>
        <Team params={params} />
      </Suspense>
    </main>
  );
}
