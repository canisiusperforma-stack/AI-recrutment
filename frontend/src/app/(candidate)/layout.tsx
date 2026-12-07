"use client";

import type { ReactNode } from "react";
import {
  BarChart3,
  Bell,
  Bookmark,
  Bot,
  BriefcaseBusiness,
  FileText,
  LayoutDashboard,
  MessageSquare,
  Send,
  User,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import type { NavItem } from "@/components/layout/sidebar";
import { RoleGuard } from "@/features/auth/components/role-guard";

const items: NavItem[] = [
  { href: "/candidate/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/candidate/jobs", label: "Offres disponibles", icon: BriefcaseBusiness },
  { href: "/candidate/saved", label: "Offres sauvegardées", icon: Bookmark },
  { href: "/candidate/profile", label: "Profil", icon: User },
  { href: "/candidate/cv", label: "Mes CV", icon: FileText },
  { href: "/candidate/applications", label: "Candidatures", icon: Send },
  { href: "/candidate/statistics", label: "Statistiques", icon: BarChart3 },
  { href: "/candidate/notifications", label: "Notifications", icon: Bell },
  { href: "/candidate/messages", label: "Messagerie", icon: MessageSquare },
  { href: "/candidate/assistant", label: "Assistant IA", icon: Bot },
];

export default function CandidateLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allowed={["CANDIDATE"]}>
      <DashboardShell title="Candidat" items={items}>
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}
