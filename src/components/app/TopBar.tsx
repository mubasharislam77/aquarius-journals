import Link from "next/link";
import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { getCurrentUser } from "@/lib/dal";
import { logout } from "@/app/actions/auth";
import { Logo } from "@/components/ui/Logo";
import { MobileMenu } from "@/components/app/MobileMenu";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { getInstitution } from "@/lib/institution";
import { InstitutionLockup } from "@/components/ui/InstitutionBrand";
import { Skeleton } from "@/components/ui/primitives";

async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) return null;
  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <div className="hidden text-right lg:block">
        <div className="text-[13px] font-medium leading-tight text-slate-800">{user.name}</div>
        <div className="text-[11px] leading-tight text-slate-500">{user.email}</div>
      </div>
      <div className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-aqua-400 to-indigo-500 text-xs font-semibold text-white">{initials}</div>
      <ThemeToggle className="hidden md:grid" />
      <MobileMenu name={user.name} email={user.email} />
      <form action={logout} className="hidden md:block">
        <button type="submit" title="Sign out" className="grid size-9 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
          <LogOut className="size-4" />
        </button>
      </form>
    </div>
  );
}

export function TopBar() {
  const institution = getInstitution();
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-6 xl:gap-8">
          <div className="flex shrink-0 items-center gap-2.5">
            <Link href="/dashboard" aria-label="Dashboard">
              <Logo />
            </Link>
            {institution && (
              <a href={institution.website} target="_blank" rel="noreferrer" title={institution.name} className="inline-flex">
                <InstitutionLockup institution={institution} />
              </a>
            )}
          </div>
          <nav className="hidden items-center gap-1 text-sm md:flex">
            <Link href="/dashboard" className="rounded-lg px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900">
              Dashboard
            </Link>
            <Link href="/journals/new" className="rounded-lg px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900">
              New journal
            </Link>
            <Link href="/guide" className="rounded-lg px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900">
              Guide
            </Link>
          </nav>
        </div>
        <Suspense fallback={<Skeleton className="h-9 w-48" />}>
          <UserMenu />
        </Suspense>
      </div>
    </header>
  );
}
