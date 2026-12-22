"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, Images, KeyRound, LayoutDashboard, Menu, ScrollText, Users, X } from "lucide-react";

import { SpeciverseMark } from "@/components/brand/speciverse-mark";

import { LogoutButton } from "@/components/admin/logout-button";
import { NavigationProgress } from "@/components/admin/navigation-progress";
import { useRealtime } from "@/hooks/use-realtime";
import { roleLabel, type PublicUser } from "@/lib/auth/types";
import { cn } from "@/lib/utils";

type AdminShellProps = {
  user: PublicUser;
  children: React.ReactNode;
};

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/species", label: "Species", icon: Images },
  { href: "/admin/users", label: "Users", icon: Users, adminOnly: true },
  { href: "/admin/contributors", label: "Contributors", icon: GraduationCap, adminOnly: true },
  { href: "/admin/logs", label: "Logs", icon: ScrollText, adminOnly: true },
  { href: "/admin/account", label: "Account", icon: KeyRound },
];

export function AdminShell({ user, children }: AdminShellProps) {
  const pathname = usePathname();
  const { isConnected } = useRealtime();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close mobile nav when route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Prevent body scroll when mobile nav is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const visibleLinks = links.filter((link) => !link.adminOnly || user.role === "admin");

  const sidebarContent = (
    <>
      <Link href="/admin" className="inline-flex items-center gap-2 text-forest">
        <SpeciverseMark className="size-8" />
        <span className="font-serif text-base tracking-tight">
          Speci<em className="text-moss">Verse</em>
        </span>
      </Link>
      <nav className="flex flex-col gap-1" aria-label="Admin">
        {visibleLinks.map((link) => {
          const Icon = link.icon;
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-2 rounded-md px-3 py-2.5 text-sm transition-colors",
                active ? "bg-primary text-primary-foreground" : "hover:bg-accent",
              )}
            >
              <Icon size={16} />
              {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">{user.name}</p>
            <p className="text-xs text-muted-foreground">{roleLabel(user.role)}</p>
          </div>
          <span
            title={isConnected ? "Realtime connected" : "Connecting..."}
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium ${
              isConnected
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                isConnected ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
              }`}
            />
            {isConnected ? "Live" : "Offline"}
          </span>
        </div>
        <LogoutButton />
        <Link href="/" className="block text-xs text-muted-foreground underline-offset-4 hover:underline">
          View the field guide
        </Link>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-background text-foreground md:grid md:grid-cols-[250px_1fr]">
      <NavigationProgress />
      {/* ── Mobile Top Bar ── */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-border bg-card px-4 py-3 md:hidden">
        <Link href="/admin" className="inline-flex items-center gap-2 text-forest">
          <SpeciverseMark className="size-7" />
          <span className="font-serif text-sm tracking-tight">
            Speci<em className="text-moss">Verse</em>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* ── Mobile Overlay ── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Mobile Slide-In Drawer ── */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col gap-6 border-r border-border bg-card px-5 py-6 transition-transform duration-300 ease-in-out md:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="absolute right-3 top-3 rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
        {sidebarContent}
      </aside>

      {/* ── Desktop Sidebar ── */}
      <aside className="hidden flex-col gap-8 border-r border-border bg-card px-5 py-6 md:flex md:min-h-screen">
        {sidebarContent}
      </aside>

      {/* ── Main Content ── */}
      <div className="px-4 py-6 sm:px-5 sm:py-8 md:px-10">{children}</div>
    </div>
  );
}
