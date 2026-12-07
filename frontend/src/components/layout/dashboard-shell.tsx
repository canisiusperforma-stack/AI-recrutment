"use client";

import type { ReactNode } from "react";
import { Menu, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { NotificationBell } from "@/components/layout/notification-bell";
import { UserMenu } from "@/components/layout/user-menu";
import { useUiStore } from "@/stores/ui-store";
import { Sidebar, type NavItem } from "./sidebar";

export function DashboardShell({
  title,
  items,
  children,
}: {
  title: string;
  items: NavItem[];
  children: ReactNode;
}) {
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);

  return (
    <div className="surface-gradient min-h-screen">
      <Sidebar items={items} title={title} />
      <div className="lg:pl-[268px]">
        <header className="glass sticky top-0 z-30 flex h-[72px] items-center gap-3 border-b border-border/70 px-4 sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={toggleSidebar} aria-label="Ouvrir le menu">
            <Menu className="h-5 w-5" />
          </Button>
          <div className="hidden max-w-md flex-1 items-center gap-2 rounded-xl border border-border bg-surface/70 px-3 py-2 md:flex">
            <Search className="h-4 w-4 text-muted" />
            <input
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted/70"
              placeholder="Rechercher une offre, un candidat..."
              aria-label="Recherche globale"
            />
            <kbd className="hidden rounded-md border border-border bg-surface-muted px-1.5 py-0.5 text-[10px] text-muted lg:block">⌘ K</kbd>
          </div>
          <div className="ml-auto flex items-center gap-1">
            <span className="mr-2 hidden items-center gap-1.5 rounded-full border border-primary/20 bg-primary-soft px-3 py-1.5 text-[11px] font-medium text-primary xl:flex">
              <Sparkles className="h-3.5 w-3.5" /> Mode IA actif
            </span>
            <ThemeToggle />
            <NotificationBell />
            <UserMenu />
          </div>
        </header>
        <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
