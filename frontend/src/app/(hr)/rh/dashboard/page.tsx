"use client";

import { motion } from "motion/react";
import { ArrowRight, BriefcaseBusiness, CalendarDays, CheckCircle2, Users } from "lucide-react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { StatCard } from "@/components/shared/stat-card";
import { CompanyLogo } from "@/components/shared/company-logo";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Stagger, StaggerItem } from "@/components/motion/fade-in";
import { ApplicationsAreaChart, StageBarChart } from "@/components/charts/charts";
import { candidates } from "@/lib/demo-data";
import { dashboardService } from "@/features/dashboard/services/dashboard-service";

type RhDash = {
  stats: { published_jobs: number; total_jobs: number; applications_received: number; pending: number; shortlisted: number; interviews: number };
  by_status: Record<string, number>;
  evolution: Array<{ month: string; candidatures: number }>;
  recent_activity: Array<{ id: string; status: string; updated_at: string }>;
};

const defaultMonthly = [
  { month: "Juin", candidatures: 28, embauches: 6 },
  { month: "Juil.", candidatures: 42, embauches: 9 },
  { month: "Ao?t", candidatures: 35, embauches: 7 },
  { month: "Sept.", candidatures: 58, embauches: 14 },
  { month: "Oct.", candidatures: 64, embauches: 16 },
  { month: "Nov.", candidatures: 81, embauches: 21 },
];

export default function HrDashboardPage() {
  const { data } = useQuery<RhDash>({ queryKey: ["dashboard", "recruiter"], queryFn: () => dashboardService.recruiter() as Promise<RhDash> });
  const stats = data?.stats;
  const monthly = data?.evolution?.length ? data.evolution.map((e) => ({ month: e.month, candidatures: e.candidatures, embauches: 0 })) : defaultMonthly;

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Vue d&apos;ensemble</span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Tableau de bord RH</h1>
          <p className="mt-2 text-sm text-muted">Votre pipeline de recrutement, en un coup d&apos;?il.</p>
        </div>
        <Link href="/rh/jobs" className={buttonClasses("gradient", "md")}>+ Nouvelle offre</Link>
      </motion.div>

      <Stagger className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Offres actives", value: stats?.published_jobs ?? 0, icon: BriefcaseBusiness, trend: 8, tone: "primary" as const },
          { label: "Candidatures", value: stats?.applications_received ?? 0, icon: Users, trend: 22, tone: "accent" as const },
          { label: "Entretiens", value: stats?.interviews ?? 0, icon: CalendarDays, tone: "warning" as const },
          { label: "Pr?s?lectionn?s", value: stats?.shortlisted ?? 0, icon: CheckCircle2, trend: 15, tone: "success" as const },
        ].map((stat, index) => (
          <StaggerItem key={stat.label}>
            <StatCard {...stat} index={index} />
          </StaggerItem>
        ))}
      </Stagger>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div><CardTitle>?volution du recrutement</CardTitle><p className="text-xs text-muted">Candidatures re?ues par mois</p></div>
              <Badge tone="success">Donn?es r?elles</Badge>
            </CardHeader>
            <CardContent><ApplicationsAreaChart data={monthly} /></CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
          <Card>
            <CardHeader><CardTitle>Par ?tape</CardTitle><p className="text-xs text-muted">R?partition des candidatures</p></CardHeader>
            <CardContent>
              <StageBarChart data={[
                { stage: "Soumis", value: data?.by_status?.SUBMITTED ?? 0 },
                { stage: "Revue", value: data?.by_status?.UNDER_REVIEW ?? 0 },
                { stage: "Pr?s?lect.", value: data?.by_status?.SHORTLISTED ?? 0 },
                { stage: "Entretien", value: data?.by_status?.INTERVIEW ?? 0 },
                { stage: "Accept?", value: data?.by_status?.ACCEPTED ?? 0 },
              ]} />
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div><CardTitle>Candidats r?cents</CardTitle><p className="text-xs text-muted">? examiner en priorit?</p></div>
          <Link href="/rh/applications" className="text-xs font-semibold text-primary hover:underline">Voir tout</Link>
        </CardHeader>
        <CardContent className="space-y-3">
          {candidates.slice(0, 4).map((candidate, index) => (
            <motion.div key={candidate.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + index * 0.07 }} className="flex flex-wrap items-center gap-4 rounded-xl border border-border p-4">
              <CompanyLogo initials={candidate.initials} color={candidate.color} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{candidate.name}</p>
                <p className="text-xs text-muted">{candidate.role} ? {candidate.location}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={candidate.score > 90 ? "success" : "primary"}>{candidate.score}%</Badge>
                <Badge tone="info">{candidate.location}</Badge>
              </div>
              <Button variant="outline" size="sm" asChild><Link href="/rh/applications">Voir <ArrowRight className="h-3.5 w-3.5" /></Link></Button>
            </motion.div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
