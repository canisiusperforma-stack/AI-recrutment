"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Building2, CalendarDays } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/controls";
import { ApplicationPipeline } from "@/components/shared/application-pipeline";
import { CompanyLogo } from "@/components/shared/company-logo";
import { useApplications } from "@/features/applications/hooks/useApplications";
import type { ApplicationStatus } from "@/features/applications/types";

const tabs = ["Toutes", "En cours", "Acceptées", "Refusées"] as const;
const tone: Record<ApplicationStatus, BadgeTone> = {
  SUBMITTED: "info",
  UNDER_REVIEW: "primary",
  SHORTLISTED: "accent",
  INTERVIEW: "warning",
  ACCEPTED: "success",
  REJECTED: "danger",
};
const pipelineStage: Record<ApplicationStatus, "NOUVEAU" | "PRÉSÉLECTION" | "ENTRETIEN" | "ÉVALUATION" | "OFFRE"> = {
  SUBMITTED: "NOUVEAU",
  UNDER_REVIEW: "ÉVALUATION",
  SHORTLISTED: "PRÉSÉLECTION",
  INTERVIEW: "ENTRETIEN",
  ACCEPTED: "OFFRE",
  REJECTED: "NOUVEAU",
};

export default function CandidateApplicationsPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Toutes");
  const { data: items = [], isPending } = useApplications();

  const filtered = items.filter((item) => {
    if (tab === "En cours") return !["ACCEPTED", "REJECTED"].includes(item.status);
    if (tab === "Acceptées") return item.status === "ACCEPTED";
    if (tab === "Refusées") return item.status === "REJECTED";
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Suivi</span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Mes candidatures</h1>
          <p className="mt-2 text-sm text-muted">Suivez chaque étape, en temps réel et sans surprise.</p>
        </div>
        <Tabs value={tab} onValueChange={(value) => setTab(value as (typeof tabs)[number])}>
          <TabsList>{tabs.map((item) => <TabsTrigger key={item} value={item}>{item}</TabsTrigger>)}</TabsList>
        </Tabs>
      </div>

      {isPending ? (
        <div className="space-y-3"><CardSkeleton /><CardSkeleton /><CardSkeleton /></div>
      ) : filtered.length ? (
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
            {filtered.map((item, index) => (
              <motion.div key={item.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }}>
                <Card className="p-5 transition-all hover:shadow-md">
                  <div className="flex flex-wrap items-start gap-4">
                    <CompanyLogo initials={item.company_name.slice(0, 2).toUpperCase() || "AI"} color="from-violet-500 to-indigo-500" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold">{item.job_title}</h2>
                        <Badge tone={tone[item.status]}>{item.status.replace("_", " ")}</Badge>
                        {item.ai_score && <Badge tone="primary">{Math.round(item.ai_score)}% match</Badge>}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                        <span className="inline-flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" /> {item.company_name}</span>
                        <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> {new Date(item.created_at).toLocaleDateString("fr-FR")}</span>
                      </div>
                      <div className="mt-5 max-w-3xl"><ApplicationPipeline current={pipelineStage[item.status]} /></div>
                    </div>
                    <Button variant="ghost" size="icon" asChild aria-label="Voir le détail">
                      <Link href={`/candidate/applications/${item.id}`}><ArrowUpRight className="h-4 w-4" /></Link>
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      ) : (
        <EmptyState
          title="Aucune candidature ici"
          description="Postulez à une offre pour la retrouver dans ce suivi."
          action={<Link href="/candidate/jobs" className="mt-3"><Button variant="outline">Voir les offres</Button></Link>}
        />
      )}
    </div>
  );
}
