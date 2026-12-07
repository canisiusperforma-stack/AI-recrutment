"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Bot, BriefcaseBusiness, Building2, ShieldCheck, Users } from "lucide-react";
import Link from "next/link";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Stagger, StaggerItem } from "@/components/motion/fade-in";
import { ApplicationsAreaChart } from "@/components/charts/charts";
import { activityLogs } from "@/lib/demo-data";
import { cn } from "@/lib/utils";
import { dashboardService } from "@/features/dashboard/services/dashboard-service";

type AdminDash = { stats: { users:number; candidates:number; recruiters:number; jobs:number; applications:number }; ai_services: { rag_backend:string; matching:string; extraction:string }; recent_users: Array<{id:string; email:string; role:string; created_at:string}> };

const monthly = [
  { month: "Juin", candidatures: 120, embauches: 24 },
  { month: "Juil.", candidatures: 168, embauches: 35 },
  { month: "Août", candidatures: 142, embauches: 29 },
  { month: "Sept.", candidatures: 210, embauches: 48 },
  { month: "Oct.", candidatures: 246, embauches: 55 },
  { month: "Nov.", candidatures: 298, embauches: 68 },
];

export default function AdminDashboardPage() {
  const { data } = useQuery<AdminDash>({ queryKey:["dashboard","admin"], queryFn: () => dashboardService.admin() as Promise<AdminDash> });
  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Supervision</span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Tableau de bord administrateur</h1>
          <p className="mt-2 text-sm text-muted">Vue globale de la plateforme et de ses services IA.</p>
        </div>
        <Badge tone="success" className="gap-1.5"><span className="h-2 w-2 animate-pulse rounded-full bg-success" /> Tous les systèmes opérationnels</Badge>
      </motion.div>

      <Stagger className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Utilisateurs", value: 1284, icon: Users, trend: 12, tone: "primary" as const },
          { label: "Entreprises", value: 42, icon: Building2, trend: 6, tone: "accent" as const },
          { label: "Offres modérées", value: 318, icon: BriefcaseBusiness, trend: 9, tone: "success" as const },
          { label: "Candidatures", value: data?.stats?.applications ?? 0, icon: Bot, trend: 24, tone: "warning" as const },
        ].map((stat, index) => <StaggerItem key={stat.label}><StatCard {...stat} index={index} /></StaggerItem>)}
      </Stagger>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-center justify-between"><div><CardTitle>Activité de la plateforme</CardTitle><p className="text-xs text-muted">Candidatures et embauches sur 6 mois</p></div><Badge tone="primary">2026</Badge></CardHeader>
          <CardContent><ApplicationsAreaChart data={monthly} /></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-center justify-between"><div><CardTitle>Journal d&apos;activité</CardTitle><p className="text-xs text-muted">Dernières actions sensibles</p></div><Link href="/admin/logs" className="text-xs font-semibold text-primary hover:underline">Tout voir →</Link></CardHeader>
          <CardContent className="space-y-3">
            {activityLogs.slice(0, 4).map((log, index) => (
              <motion.div key={log.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} className="flex items-start gap-3">
                <span className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", log.tone === "primary" && "bg-primary", log.tone === "success" && "bg-success", log.tone === "info" && "bg-accent", log.tone === "warning" && "bg-warning")} />
                <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium">{log.action}</p><p className="truncate text-[11px] text-muted">{log.actor} · {log.target}</p></div>
                <span className="text-[10px] text-muted">{log.time}</span>
              </motion.div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="border-primary/20 bg-gradient-to-br from-primary-soft to-accent/5">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="flex items-center gap-4"><ShieldCheck className="h-8 w-8 text-primary" /><div><p className="font-semibold">Conformité & sécurité</p><p className="text-sm text-muted">RBAC, sessions rotatives et audits actifs sur tous les espaces.</p></div></div>
          <div className="mt-6 rounded-xl border border-border p-4">
            <p className="text-sm font-semibold">?tat des services IA</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <Badge tone="success">RAG: {data?.ai_services?.rag_backend ?? "local"}</Badge>
              <Badge tone="success">Matching: {data?.ai_services?.matching ?? "available"}</Badge>
              <Badge tone="success">Extraction: {data?.ai_services?.extraction ?? "available"}</Badge>
            </div>
          </div>
          <Link href="/admin/ai-supervision" className="mt-4 inline-flex h-10 items-center rounded-xl bg-primary px-5 text-sm font-medium text-white hover:brightness-110">Superviser l&apos;IA</Link>
        </CardContent>
      </Card>
    </div>
  );
}
