"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsLeft, ChevronsRight, Database, FlaskConical, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-provider";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";
import { isActive, NAV_ITEMS } from "./nav";

const COLLAPSE_KEY = "pcms:v1:sidebar-collapsed";

export function PsuLogo({ size = 40, className }: { size?: number; className?: string }) {
  // Official seal, displayed unaltered on a white tile (aspect ratio preserved).
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-sm ring-1 ring-black/5", className)} style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/psu-logo.jpg" alt="Pangasinan State University official seal" width={size - 8} height={size - 8} className="h-full w-full object-contain" />
    </span>
  );
}

function SidebarContent({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname() ?? "/";
  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex items-center gap-3 px-4 pb-5 pt-5", collapsed && "justify-center px-2")}>
        <PsuLogo size={collapsed ? 40 : 48} />
        {!collapsed ? (
          <div className="min-w-0 leading-tight">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-300">Pangasinan State University</p>
            <p className="mt-0.5 text-sm font-semibold text-white">Pollution Control Management System</p>
          </div>
        ) : null}
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active ? "bg-white/12 text-white" : "text-brand-100/80 hover:bg-white/6 hover:text-white",
                collapsed && "justify-center px-0",
              )}
            >
              {active ? <span className="absolute inset-y-1.5 left-0 w-1 rounded-r bg-gold-400" aria-hidden /> : null}
              <Icon className={cn("size-5 shrink-0", active ? "text-gold-300" : "text-brand-200/80 group-hover:text-white")} />
              {!collapsed ? <span className="truncate">{item.label}</span> : null}
            </Link>
          );
        })}
      </nav>
      {!collapsed ? (
        <p className="px-5 py-4 text-[11px] leading-relaxed text-brand-200/70">Waste Management and Pollution Control Office · Prototype</p>
      ) : null}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, mode, signOut } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => setMobileOpen(false), [pathname]);

  const toggle = () => {
    setCollapsed((c) => {
      try {
        window.localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      } catch {
        /* ignore */
      }
      return !c;
    });
  };

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "no-print fixed inset-y-0 left-0 z-30 hidden bg-gradient-to-b from-brand-900 to-brand-950 transition-[width] duration-200 lg:block",
          collapsed ? "w-[76px]" : "w-72",
        )}
      >
        <SidebarContent collapsed={collapsed} />
        <button
          type="button"
          onClick={toggle}
          className="absolute -right-3 top-8 flex size-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm hover:text-brand-700 cursor-pointer"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronsRight className="size-3.5" /> : <ChevronsLeft className="size-3.5" />}
        </button>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-brand-950/50" onClick={() => setMobileOpen(false)} aria-hidden />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-gradient-to-b from-brand-900 to-brand-950 pt-8 shadow-pop">
            <button type="button" onClick={() => setMobileOpen(false)} className="absolute right-3 top-3 rounded-md p-1.5 text-brand-100 hover:bg-white/10 cursor-pointer" aria-label="Close menu">
              <X className="size-5" />
            </button>
            <SidebarContent collapsed={false} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className={cn("flex min-h-screen flex-col transition-[padding] duration-200", collapsed ? "lg:pl-[76px]" : "lg:pl-72")}>
        <header className="no-print sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button type="button" onClick={() => setMobileOpen(true)} className="-ml-1 rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer" aria-label="Open menu">
            <Menu className="size-5" />
          </button>
          <div className="flex items-center gap-2 lg:hidden">
            <PsuLogo size={30} className="rounded-lg p-0.5" />
            <span className="text-sm font-semibold text-ink">PSU PCMS</span>
          </div>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {mode === "demo" ? (
              <span className="hidden items-center gap-1.5 rounded-full bg-gold-100 px-2.5 py-1 text-xs font-medium text-gold-700 ring-1 ring-gold-300 sm:inline-flex" title="Data is stored in this browser. Records marked SAMPLE are fictitious.">
                <FlaskConical className="size-3.5" /> Demonstration Mode
              </span>
            ) : (
              <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200 sm:inline-flex">
                <Database className="size-3.5" /> Supabase connected
              </span>
            )}
            {user ? (
              <div className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-1 sm:pr-2">
                <span className="flex size-7 items-center justify-center rounded-full bg-brand-700 text-xs font-semibold text-white" aria-hidden>
                  {user.fullName
                    .split(/\s+/)
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </span>
                <span className="hidden min-w-0 leading-tight sm:block">
                  <span className="block max-w-40 truncate text-xs font-medium text-ink">{user.fullName}</span>
                  <span className="block text-[11px] text-slate-500">{ROLE_LABELS[user.role]}</span>
                </span>
                <button type="button" onClick={() => void signOut()} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-red-600 cursor-pointer" aria-label="Sign out" title="Sign out">
                  <LogOut className="size-4" />
                </button>
              </div>
            ) : null}
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        <footer className="no-print border-t border-slate-200 px-6 py-4 text-xs text-slate-500">
          Pangasinan State University · Pollution Control Management System (prototype). Records marked <span className="font-semibold text-fuchsia-700">SAMPLE</span> are fictitious demonstration data.
        </footer>
      </div>
    </div>
  );
}
