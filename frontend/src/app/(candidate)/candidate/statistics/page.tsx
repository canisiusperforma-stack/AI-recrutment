"use client";

import { motion } from "motion/react";
import { Eye, Send, TrendingUp, Users } from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ApplicationsAreaChart, StageDonut } from "@/components/charts/charts";
import { useApplicationStats } from "@/features/applications/hooks/useApplications";
import type { ApplicationStatus } from "@/features/applications/types";

const monthly = [
  { month: "Juin", candidatures: 4, embauches: 1 },
  { month: "Juil.", candidatures: 7, embauches: 2 },
  { month: "Août", candidatures: 5, embauches: 1 },
  { month: "Sept.", candidatures: 11, embauches: 3 },
  { month: "Oct.", candidatures: 9, embauches: 2 },
  { month: "Nov.", candidatures: 14, embauches: 4 },
];

export default function CandidateStatisticsPage() {
  const { data: stats } = useApplicationStats();
  const byStatus: Partial<Record<ApplicationStatus, number>> = stats?.by_status ?? {};
  const active = (byStatus.SUBMITTED ?? 0) + (byStatus.UNDER_REVIEW ?? 0) + (byStatus.SHORTLISTED ?? 0) + (byStatus.INTERVIEW ?? 0);

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Analyses</span>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Mes statistiques</h1>
        <p className="mt-2 text-sm text-muted">Comprenez ce qui fonctionne et ajustez votre stratégie.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Candidatures envoyées" value={stats?.total ?? 0} icon={Send} trend={18} index={0} />
        <StatCard label="En cours" value={active} icon={Users} trend={12} tone="accent" index={1} />
        <StatCard label="Score moyen" value={stats?.average_score ?? 0} suffix="%" icon={TrendingUp} tone="success" index={2} />
        <StatCard label="Vues du profil" value={268} icon={Eye} tone="warning" index={3} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div><CardTitle>Activité sur 6 mois</CardTitle><p className="text-xs text-muted">Candidatures et retours positifs</p></div>
            </CardHeader>
            <CardContent><ApplicationsAreaChart data={monthly} /></CardContent>
          </Card>
        </motion.div>
        <Card>
          <CardHeader><CardTitle>Répartition des étapes</CardTitle></CardHeader>
          <CardContent>
            <StageDonut data={[
              { name: "Envoyées", value: byStatus.SUBMITTED ?? 1, color: "var(--primary)" },
              { name: "Présélection", value: byStatus.SHORTLISTED ?? 1, color: "var(--accent)" },
              { name: "Entretien", value: byStatus.INTERVIEW ?? 1, color: "var(--success)" },
              { name: "Acceptées", value: byStatus.ACCEPTED ?? 1, color: "var(--warning)" },
            ]} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
