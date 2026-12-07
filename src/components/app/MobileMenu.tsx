"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BookOpen, LayoutDashboard, LogOut, Menu, Moon, Plus, Sun, X } from "lucide-react";
import { useTheme } from "@/components/app/ThemeToggle";
import { logout } from "@/app/actions/auth";

export function MobileMenu({ name, email }: { name: string; email: string }) {
  const [open, setOpen] = useState(false);
  const { dark, toggle } = useTheme();
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);
  const links = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/journals/new", label: "New journal", icon: Plus },
    { href: "/guide", label: "Guide", icon: BookOpen },
  ];
  return (
    <div className="md:hidden">
      <button onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="grid size-10 place-items-center rounded-xl text-slate-600 hover:bg-slate-100">
        <Menu className="size-5" />
      </button>
      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-navy-950/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="aq-fade-up absolute inset-x-3 top-3 rounded-3xl bg-white p-4 shadow-2xl ring-1 ring-slate-200">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-slate-900">{name}</div>
                <div className="truncate text-xs text-slate-500">{email}</div>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-100">
                <X className="size-5" />
              </button>
            </div>
            <nav className="mt-2 grid gap-1">
              {links.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-medium ${pathname === href ? "bg-aqua-50 text-aqua-900" : "text-slate-700 hover:bg-slate-50"}`}>
                  <Icon className="size-5 text-slate-400" /> {label}
                </Link>
              ))}
            </nav>
            <button type="button" onClick={toggle} className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-medium text-slate-700 hover:bg-slate-50">
              {dark ? <Sun className="size-5 text-slate-400" /> : <Moon className="size-5 text-slate-400" />} {dark ? "Light mode" : "Dark mode"}
            </button>
            <form action={logout} className="mt-2 border-t border-slate-100 pt-2">
              <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-medium text-rose-600 hover:bg-rose-50">
                <LogOut className="size-5" /> Sign out
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
