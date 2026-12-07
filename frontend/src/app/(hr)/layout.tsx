"use client";

import type { ReactNode } from "react";
import {
  BarChart3,
  Bot,
  BriefcaseBusiness,
  CalendarDays,
  FileCheck2,
  LayoutDashboard,
  MessageSquare,
  Users,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import type { NavItem } from "@/components/layout/sidebar";
import { RoleGuard } from "@/features/auth/components/role-guard";

const items: NavItem[] = [
  { href: "/rh/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/rh/jobs", label: "Offres", icon: BriefcaseBusiness },
  { href: "/rh/applications", label: "Candidatures", icon: Users },
  { href: "/rh/interviews", label: "Entretiens", icon: CalendarDays },
  { href: "/rh/reports", label: "Rapports", icon: BarChart3 },
  { href: "/rh/messages", label: "Messagerie", icon: MessageSquare },
  { href: "/rh/assistant", label: "Assistant IA", icon: Bot },
  { href: "/rh/evaluations", label: "Évaluations", icon: FileCheck2 },
];

export default function HrLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allowed={["RH", "ADMIN"]}>
      <DashboardShell title="RH" items={items}>
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}
