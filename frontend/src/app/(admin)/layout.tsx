"use client";

import type { ReactNode } from "react";
import {
  BriefcaseBusiness,
  Building2,
  Cpu,
  LayoutDashboard,
  ScrollText,
  Settings,
  ShieldCheck,
  Tags,
  Users,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import type { NavItem } from "@/components/layout/sidebar";
import { RoleGuard } from "@/features/auth/components/role-guard";

const items: NavItem[] = [
  { href: "/admin/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/admin/users", label: "Utilisateurs", icon: Users },
  { href: "/admin/rh-accounts", label: "Comptes RH", icon: ShieldCheck },
  { href: "/admin/roles", label: "Rôles", icon: ShieldCheck },
  { href: "/admin/categories", label: "Catégories", icon: Tags },
  { href: "/admin/companies", label: "Entreprises", icon: Building2 },
  { href: "/admin/departments", label: "Départements", icon: Building2 },
  { href: "/admin/jobs-moderation", label: "Modération offres", icon: BriefcaseBusiness },
  { href: "/admin/settings", label: "Configuration", icon: Settings },
  { href: "/admin/logs", label: "Journaux", icon: ScrollText },
  { href: "/admin/ai-supervision", label: "Supervision IA", icon: Cpu },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allowed={["ADMIN"]}>
      <DashboardShell title="Administration" items={items}>
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}
