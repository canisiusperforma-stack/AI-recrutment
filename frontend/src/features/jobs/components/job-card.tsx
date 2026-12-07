"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight, Bookmark, MapPin, Sparkles } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { CompanyLogo } from "@/components/shared/company-logo";
import { useToast } from "@/components/ui/toast";
import { jobsService } from "../services/jobs-service";
import type { DemoJob } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

export function JobCard({ job, index = 0 }: { job: DemoJob; index?: number }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const saveMutation = useMutation({
    mutationFn: () => (job.saved ? jobsService.unsave(job.id) : jobsService.save(job.id)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["jobs", "public"] });
      void queryClient.invalidateQueries({ queryKey: ["jobs", "saved"] });
      toast(job.saved ? "Retiré des favoris" : "Offre sauvegardée", { tone: "success" });
    },
    onError: () => toast("Connectez-vous pour sauvegarder une offre", { tone: "info" }),
  });

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45, delay: index * 0.06 }}
      whileHover={{ y: -5 }}
      className="group relative overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-sm transition-all duration-300 hover:border-primary/30 hover:shadow-glow"
    >
      <div className="absolute -right-16 -top-16 h-32 w-32 rounded-full bg-primary/5 blur-3xl transition-opacity group-hover:opacity-100 opacity-0" />
      <div className="relative flex items-start gap-4">
        <CompanyLogo initials={job.logo} color={job.color} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="truncate font-semibold tracking-tight">{job.title}</h3>
              <p className="text-sm text-muted">{job.company}</p>
            </div>
            <button
              onClick={() => saveMutation.mutate()}
              className={cn(
                "rounded-lg p-2 transition-colors hover:bg-primary-soft hover:text-primary",
                job.saved ? "text-primary" : "text-muted",
              )}
              aria-label={job.saved ? "Retirer des favoris" : "Enregistrer l'offre"}
            >
              <Bookmark className={cn("h-4 w-4", job.saved && "fill-current")} />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {job.location}</span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>{job.type}</span>
            {job.remote && <Badge tone="success">Télétravail</Badge>}
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {job.tags.map((tag) => (
              <Badge key={tag} tone="outline">{tag}</Badge>
            ))}
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
            <div>
              <p className="text-sm font-semibold">{job.salary}</p>
              <p className="text-[11px] text-muted">par an · {job.posted}</p>
            </div>
            <div className="flex items-center gap-2">
              {job.match && (
                <Badge tone="primary" className="gap-1">
                  <Sparkles className="h-3 w-3" /> {job.match}% match
                </Badge>
              )}
              <Link
                href={`/jobs/${job.id}`}
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary transition-all group-hover:bg-primary group-hover:text-white",
                )}
                aria-label={`Voir l'offre ${job.title}`}
              >
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
