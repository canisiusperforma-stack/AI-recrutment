"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowRight, Bell, BriefcaseBusiness, Sparkles, TrendingUp } from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import { ApplicationPipeline } from "@/components/shared/application-pipeline";
import { CompanyLogo } from "@/components/shared/company-logo";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/controls";
import { Stagger, StaggerItem } from "@/components/motion/fade-in";
import { useSession } from "@/features/auth/hooks/useSession";
import { applications as demoApplications, jobs, notifications as demoNotifications } from "@/lib/demo-data";
import { dashboardService } from "@/features/dashboard/services/dashboard-service";

type CandidateDashboardData = {
  stats: { total: number; in_progress: number; shortlisted: number; interviews: number; accepted: number; rejected: number };
  recent_notifications: Array<{ id: string; title: string; body: string; created_at: string; read_at: string | null }>;
  recent_conversations: Array<{ id: string; last_message_text: string | null; updated_at: string | null }>;
};

export function CandidateDashboard() {
  const { user } = useSession();
  const { data } = useQuery<CandidateDashboardData>({
    queryKey: ["dashboard", "candidate"],
    queryFn: () => dashboardService.candidate() as Promise<CandidateDashboardData>,
  });
  const stats = data?.stats;

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Votre espace</span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Bonjour {user?.first_name ?? "Candidat"} <span className="gradient-text">??</span>
          </h1>
          <p className="mt-2 text-sm text-muted">Voici o? en sont vos candidatures aujourd&apos;hui.</p>
        </div>
        <Link href="/jobs" className={buttonClasses("gradient", "md")}>
          D?couvrir des offres <ArrowRight className="h-4 w-4" />
        </Link>
      </motion.div>

      <Stagger className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Candidatures", value: stats?.total ?? demoApplications.length, icon: BriefcaseBusiness, trend: 24, tone: "primary" as const },
          { label: "En cours", value: stats?.in_progress ?? 0, icon: Sparkles, trend: 12, tone: "accent" as const },
          { label: "Entretiens", value: stats?.interviews ?? 0, icon: TrendingUp, trend: 6, tone: "success" as const },
          { label: "Notifications", value: data?.recent_notifications?.filter((n) => !n.read_at).length ?? demoNotifications.length, icon: Bell, tone: "warning" as const },
        ].map((stat, index) => (
          <StaggerItem key={stat.label}>
            <StatCard {...stat} index={index} />
          </StaggerItem>
        ))}
      </Stagger>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div><CardTitle>Candidatures en cours</CardTitle><p className="text-xs text-muted">Suivi visuel de vos d?marches</p></div>
            <Link href="/candidate/applications" className="text-xs font-semibold text-primary hover:underline">Tout voir</Link>
          </CardHeader>
          <CardContent className="space-y-5">
            {demoApplications.slice(0, 3).map((application, index) => (
              <motion.div
                key={application.id}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 + index * 0.1 }}
                className="rounded-xl border border-border p-4 transition-colors hover:bg-surface-muted/50"
              >
                <div className="flex flex-wrap items-start gap-4">
                  <CompanyLogo initials={application.company.slice(0, 2).toUpperCase()} color="from-violet-500 to-indigo-500" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold">{application.job}</p>
                      <Badge tone="primary">{application.stage}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted">{application.company}</p>
                    <div className="mt-4"><ApplicationPipeline current={application.stage} /></div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted">Score IA</p>
                    <p className="mt-1 text-lg font-semibold text-primary">{application.score}%</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2"><Bell className="h-4 w-4 text-primary" /> Notifications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(data?.recent_notifications?.length ? data.recent_notifications : demoNotifications).slice(0, 4).map((item: {id:string; title:string; body:string; read_at?: string | null; unread?: boolean}) => (
                <div key={item.id} className="flex gap-3 rounded-xl p-2 transition-colors hover:bg-surface-muted">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${!item.read_at && item.read_at !== undefined ? "bg-primary" : item.unread ? "bg-primary" : "bg-border"}`} />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium">{item.title}</p>
                    <p className="truncate text-[11px] text-muted">{item.body}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <div className="bg-gradient-to-br from-primary/10 via-transparent to-accent/10 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-primary" /> Compl?tez votre profil</div>
              <p className="mt-2 text-xs leading-relaxed text-muted">Un profil complet augmente vos chances de matching IA de 40%.</p>
              <div className="mt-4 flex items-center gap-3"><Progress value={72} className="flex-1" /><span className="text-xs font-semibold text-primary">72%</span></div>
              <Button variant="outline" size="sm" className="mt-4" asChild><Link href="/candidate/profile">Compl?ter <ArrowRight className="h-3.5 w-3.5" /></Link></Button>
            </div>
          </Card>
        </div>
      </div>

      <div>
        <div className="mb-4 flex items-center justify-between">
          <div><h2 className="text-lg font-semibold">Recommand? pour vous</h2><p className="text-xs text-muted">Bas? sur votre profil et vos comp?tences</p></div>
          <Link href="/jobs" className="text-xs font-semibold text-primary hover:underline">Voir tout</Link>
        </div>
        <Stagger className="grid gap-4 md:grid-cols-3">
          {jobs.slice(0, 3).map((job) => (
            <StaggerItem key={job.id}>
              <Card className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <CompanyLogo initials={job.logo} color={job.color} />
                  <Badge tone="primary">{job.match}% match</Badge>
                </div>
                <p className="mt-4 font-semibold">{job.title}</p>
                <p className="mt-1 text-xs text-muted">{job.company} ? {job.location}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xs font-medium text-muted">{job.salary}</span>
                  <Button variant="outline" size="sm" asChild><Link href={`/jobs/${job.id}`}>Voir</Link></Button>
                </div>
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </div>
  );
}
