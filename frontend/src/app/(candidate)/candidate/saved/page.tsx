"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { ArrowUpRight, Bookmark, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { CompanyLogo } from "@/components/shared/company-logo";
import { useToast } from "@/components/ui/toast";
import { useSavedJobs } from "@/features/jobs/hooks/useJobs";
import { jobsService } from "@/features/jobs/services/jobs-service";
import { toDemoJob } from "@/features/jobs/lib/normalize";

export default function CandidateSavedJobsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: jobs = [], isPending } = useSavedJobs();

  const remove = useMutation({
    mutationFn: (id: string) => jobsService.unsave(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["jobs", "saved"] });
      toast("Offre retirée des favoris", { tone: "info" });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Favoris</span>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Offres sauvegardées</h1>
        <p className="mt-2 text-sm text-muted">Retrouvez les opportunités que vous avez mises de côté.</p>
      </div>

      {isPending ? (
        <div className="grid gap-4 md:grid-cols-2"><CardSkeleton /><CardSkeleton /></div>
      ) : jobs.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          <AnimatePresence initial={false}>
            {jobs.map((job, index) => {
              const demo = toDemoJob(job, index);
              return (
                <motion.div key={job.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}>
                  <Card className="p-5">
                    <div className="flex items-start gap-3">
                      <CompanyLogo initials={demo.logo} color={demo.color} />
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate font-semibold">{job.title}</h2>
                        <p className="text-xs text-muted">{job.company_name}</p>
                      </div>
                      <button onClick={() => remove.mutate(job.id)} className="rounded-lg p-2 text-primary hover:bg-primary-soft" aria-label="Retirer des favoris">
                        <Bookmark className="h-4 w-4 fill-current" />
                      </button>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {job.location}</span>
                      <Badge tone="outline">{job.employment_type}</Badge>
                      {job.remote && <Badge tone="success">Télétravail</Badge>}
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                      <span className="text-sm font-semibold">{demo.salary}</span>
                      <Link href={`/jobs/${job.slug}`} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                        Voir l&apos;offre <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      ) : (
        <EmptyState
          title="Aucune offre sauvegardée"
          description="Cliquez sur le marque-page d'une offre pour la retrouver ici."
          action={<Link href="/candidate/jobs" className={buttonClasses("outline", "sm")}>Parcourir les offres</Link>}
        />
      )}
    </div>
  );
}
