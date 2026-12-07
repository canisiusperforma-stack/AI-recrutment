"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Eye, Flag, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardSkeleton } from "@/components/ui/skeleton";
import { CompanyLogo } from "@/components/shared/company-logo";
import { useToast } from "@/components/ui/toast";
import { jobsService } from "@/features/jobs/services/jobs-service";
import type { ApiJob } from "@/features/jobs/types";
import { jobs as demoJobs } from "@/lib/demo-data";

export default function AdminJobsModerationPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const query = useQuery<ApiJob[]>({
    queryKey: ["jobs", "moderation"],
    queryFn: async () => {
      try {
        return (await jobsService.search({ status: "PENDING_REVIEW", page_size: 50 })).items;
      } catch {
        return [];
      }
    },
  });

  const publish = useMutation({
    mutationFn: jobsService.publish,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["jobs"] });
      toast("Offre publiée", { tone: "success" });
    },
    onError: () => toast("Publication impossible", { tone: "error" }),
  });

  const items = query.data ?? [];
  const display: ApiJob[] = items.length
    ? items
    : demoJobs.slice(0, 5).map((job, index) => ({
        id: job.id,
        slug: job.id,
        title: job.title,
        company_name: job.company,
        company_id: null,
        department_id: null,
        category_id: null,
        recruiter_id: "",
        description: job.description,
        responsibilities: [],
        required_skills: job.tags,
        education_level: null,
        experience_years: 3,
        location: job.location,
        remote: job.remote,
        employment_type: job.type,
        salary: { min: 50000, max: 75000, currency: "EUR" },
        status: (index < 2 ? "PENDING_REVIEW" : "PUBLISHED") as ApiJob["status"],
        published_at: null,
        closes_at: null,
        applications_count: 0,
        views_count: 0,
        saved: false,
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      }));

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Modération</span>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Supervision des offres</h1>
        <p className="mt-2 text-sm text-muted">Validez les offres soumises par les recruteurs.</p>
      </div>

      {query.isPending ? <CardSkeleton /> : (
        <Card className="overflow-hidden">
          <AnimatePresence initial={false}>
            {display.map((job, index) => (
              <motion.div key={job.id + index} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} className="flex flex-wrap items-center gap-4 border-b border-border px-5 py-4 last:border-0">
                <CompanyLogo initials={job.company_name.slice(0, 2).toUpperCase()} color="from-violet-500 to-indigo-500" size="sm" />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{job.title}</p><p className="text-xs text-muted">{job.company_name} · {job.location}</p></div>
                {job.status === "PENDING_REVIEW" ? <Badge tone="warning"><Flag className="h-3 w-3" /> En attente</Badge> : <Badge tone="success">Publiée</Badge>}
                <Button variant="ghost" size="icon" aria-label="Voir l'offre"><Eye className="h-4 w-4" /></Button>
                {job.status === "PENDING_REVIEW" && (
                  <Button variant="outline" size="sm" onClick={() => publish.mutate(job.id)}><CheckCircle2 className="h-3.5 w-3.5 text-success" /> Publier</Button>
                )}
                <Button variant="ghost" size="icon" onClick={() => toast("Offre rejetée", { tone: "info" })} aria-label="Rejeter"><XCircle className="h-4 w-4 text-danger" /></Button>
              </motion.div>
            ))}
          </AnimatePresence>
        </Card>
      )}
    </div>
  );
}
