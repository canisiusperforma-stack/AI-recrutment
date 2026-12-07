"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, LogOut, Settings, User } from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useSession } from "@/features/auth/hooks/useSession";
import { ROLE_LABELS } from "@/lib/roles";

export function UserMenu() {
  const { user, logout } = useSession();
  const initials = `${user?.first_name?.[0] ?? user?.email[0] ?? "U"}${user?.last_name?.[0] ?? ""}`.toUpperCase();

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="flex items-center gap-2 rounded-xl p-1 pr-2 outline-none transition-colors hover:bg-surface-muted">
        <Avatar className="h-8 w-8 overflow-hidden">
          {user?.avatar_url ? (
            <img src={user.avatar_url} alt={user.first_name ?? "Avatar"} className="h-full w-full object-cover" />
          ) : (
            <AvatarFallback>{initials}</AvatarFallback>
          )}
        </Avatar>
        <div className="hidden text-left sm:block">
          <p className="max-w-[130px] truncate text-xs font-semibold">{user?.first_name || user?.email}</p>
          <p className="text-[10px] text-muted">{user ? ROLE_LABELS[user.role] : "—"}</p>
        </div>
        <ChevronDown className="h-3.5 w-3.5 text-muted" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={10}
          className="z-50 w-56 rounded-2xl border border-border bg-surface p-2 shadow-xl"
        >
          <div className="border-b border-border px-3 py-2">
            <p className="truncate text-sm font-medium">{user?.email}</p>
            <p className="text-xs text-muted">{user ? ROLE_LABELS[user.role] : "—"}</p>
          </div>
          <DropdownMenu.Item asChild>
            <Link href={user?.role === "ADMIN" ? "/admin/profile" : user?.role === "RH" ? "/rh/profile" : "/candidate/profile"} className="mt-1 flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none hover:bg-surface-muted">
              <User className="h-4 w-4 text-muted" /> Mon profil
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild>
            <Link href="/admin/settings" className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none hover:bg-surface-muted">
              <Settings className="h-4 w-4 text-muted" /> Paramètres
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item
            onSelect={() => void logout()}
            className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-danger outline-none hover:bg-danger/10"
          >
            <LogOut className="h-4 w-4" /> Déconnexion
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
