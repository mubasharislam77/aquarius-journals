import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Clock, LinkIcon, ShieldCheck } from "lucide-react";
import { connectDb } from "@/lib/db";
import { User } from "@/lib/models";
import { getCurrentUser } from "@/lib/dal";
import { getInvite } from "@/lib/workflow-data";
import { ROLE_HINTS } from "@/lib/permissions";
import { MEMBER_ROLES } from "@/lib/types";
import { switchAccount } from "@/app/invite/actions";
import { Button, ButtonLink, Skeleton } from "@/components/ui/primitives";
import { Logo } from "@/components/ui/Logo";
import { AcceptButton, JoinForms } from "@/components/team/InviteJoin";

export const metadata: Metadata = { title: "Join a journal", robots: { index: false } };

function Message({ title, body, signedIn }: { title: string; body: string; signedIn: boolean }) {
  return (
    <div className="text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-amber-50 text-amber-700 ring-1 ring-amber-200">
        <LinkIcon className="size-6" />
      </span>
      <h1 className="mt-5 text-xl font-semibold text-slate-900">{title}</h1>
      <p className="mt-2 text-sm text-slate-500">{body}</p>
      <ButtonLink href={signedIn ? "/dashboard" : "/login"} variant="secondary" className="mt-6">
        {signedIn ? "Go to your dashboard" : "Sign in"}
      </ButtonLink>
    </div>
  );
}

async function Invite({ params }: { params: PageProps<"/invite/[token]">["params"] }) {
  const { token } = await params;
  const [invite, user] = await Promise.all([getInvite(token), getCurrentUser()]);
  if (!invite) return <Message title="This invite link isn’t valid" body="Check that you copied the whole link, or ask the journal’s managing editor for a new one." signedIn={!!user} />;
  if (invite.state !== "open") {
    const why = { expired: "This invite has expired.", revoked: "This invite was withdrawn.", used: "This invite has already been used." }[invite.state];
    return <Message title={why} body="Ask the journal’s managing editor to send you a new invite link." signedIn={!!user} />;
  }
  await connectDb();
  const hasAccount = !!(await User.exists({ email: invite.email }));
  return (
    <div>
      <div className="aq-keep relative overflow-hidden rounded-2xl p-5 text-white" style={{ background: `linear-gradient(130deg, ${invite.accent}, #0a1730 80%)` }}>
        <div className="aq-waves pointer-events-none absolute inset-0" />
        <div className="relative">
          <p className="text-xs text-white/70">{invite.inviter} invited you to</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">{invite.journalName}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 font-semibold ring-1 ring-white/20">
              <ShieldCheck className="size-3" /> {MEMBER_ROLES[invite.role]}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 ring-1 ring-white/15">
              <Clock className="size-3" /> Expires {new Date(invite.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
            </span>
          </div>
          <p className="mt-3 text-xs text-white/75">{ROLE_HINTS[invite.role]}</p>
        </div>
      </div>
      <div className="mt-8">
        {!user ? (
          <JoinForms token={token} email={invite.email} hasAccount={hasAccount} />
        ) : user.email === invite.email ? (
          <div className="space-y-3">
            <p className="text-sm text-slate-600">
              Signed in as <span className="font-medium text-slate-900">{user.email}</span>.
            </p>
            <AcceptButton token={token} />
          </div>
        ) : (
          <div className="space-y-4">
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
              You’re signed in as <b>{user.email}</b>, but this invite is for <b>{invite.email}</b>. Switch to that account to accept it.
            </p>
            <form action={switchAccount.bind(null, token)}>
              <Button type="submit" variant="secondary" className="w-full">
                Sign out and switch account
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <div className="aq-dots flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
      <main className="aq-fade-up w-full max-w-md">
        <Link href="/" className="mb-8 inline-block">
          <Logo />
        </Link>
        <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 sm:p-8">
          <Suspense
            fallback={
              <div className="space-y-4">
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            }
          >
            <Invite params={params} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
