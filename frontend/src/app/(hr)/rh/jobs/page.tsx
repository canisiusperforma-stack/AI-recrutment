"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, CalendarDays, CheckCircle2, MapPin, PauseCircle, Plus, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/overlays";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/controls";
import { CardSkeleton } from "@/components/ui/skeleton";
import { CompanyLogo } from "@/components/shared/company-logo";
import { useToast } from "@/components/ui/toast";
import { jobsService } from "@/features/jobs/services/jobs-service";
import type { ApiJob, JobStatus } from "@/features/jobs/types";
import { jobs as demoJobs } from "@/lib/demo-data";

const tabs = ["Toutes", "Publiées", "En attente", "Brouillons"] as const;

const statusTone = (status: JobStatus) =>
  status === "PUBLISHED" ? "success" : status === "PENDING_REVIEW" ? "warning" : status === "DRAFT" ? "neutral" : "primary";

export default function HrJobsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Toutes");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const query = useQuery<ApiJob[]>({
    queryKey: ["jobs", "mine"],
    queryFn: async () => {
      try {
        return (await jobsService.mine()).items;
      } catch {
        return [];
      }
    },
  });

  const action = useMutation({
    mutationFn: ({ id, type }: { id: string; type: "publish" | "suspend" | "archive" | "submit" }) => {
      if (type === "publish") return jobsService.publish(id);
      if (type === "suspend") return jobsService.suspend(id);
      if (type === "archive") return jobsService.archive(id);
      return jobsService.submit(id);
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["jobs"] });
      toast(`Offre ${variables.type === "publish" ? "publiée" : "mise à jour"}`, { tone: "success" });
    },
    onError: () => toast("Action non autorisée pour cette offre", { tone: "error" }),
  });

  const create = useMutation({
    mutationFn: jobsService.create,
    onSuccess: () => {
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["jobs"] });
      toast("Brouillon créé", { tone: "success" });
    },
    onError: () => toast("Impossible de créer l'offre", { tone: "error" }),
  });

  const source = query.data?.length ? query.data : [];
  const filtered = source.filter((job) => {
    const matchesSearch = `${job.title} ${job.company_name}`.toLowerCase().includes(search.toLowerCase());
    const matchesTab =
      tab === "Toutes" ||
      (tab === "Publiées" && job.status === "PUBLISHED") ||
      (tab === "En attente" && job.status === "PENDING_REVIEW") ||
      (tab === "Brouillons" && job.status === "DRAFT");
    return matchesSearch && matchesTab;
  });
  const display = filtered.length ? filtered : demoJobs.slice(0, 4).map((job, index) => ({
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
    status: (index === 0 ? "DRAFT" : "PUBLISHED") as JobStatus,
    published_at: null,
    closes_at: null,
    applications_count: 12,
    views_count: 120,
    saved: false,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  })) as ApiJob[];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Recrutement</span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Gestion des offres</h1>
          <p className="mt-2 text-sm text-muted">Créez, soumettez et suivez vos offres en temps réel.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button variant="gradient"><Plus className="h-4 w-4" /> Nouvelle offre</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Créer une offre</DialogTitle>
              <DialogDescription>L&apos;offre est créée en brouillon, puis soumise à validation.</DialogDescription>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                create.mutate({
                  title: String(data.get("title")),
                  company_name: String(data.get("company") || "AI Recruitment"),
                  description: String(data.get("description")),
                  responsibilities: [],
                  required_skills: String(data.get("skills") || "").split(",").map((item) => item.trim()).filter(Boolean),
                  location: String(data.get("location") || "Paris"),
                  remote: data.get("remote") === "on",
                  employment_type: String(data.get("type") || "CDI"),
                  education_level: String(data.get("education") || ""),
                  experience_years: Number(data.get("experience") || 0),
                });
              }}
            >
              <Input name="title" placeholder="Intitulé du poste" required aria-label="Intitulé du poste" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input name="company" placeholder="Entreprise" aria-label="Entreprise" />
                <Input name="location" placeholder="Localisation" defaultValue="Paris" aria-label="Localisation" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input name="skills" placeholder="Compétences (séparées par virgules)" aria-label="Compétences" />
                <Input name="education" placeholder="Niveau d'études" aria-label="Niveau d'études" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input name="experience" type="number" min="0" placeholder="Années d'expérience" aria-label="Années d'expérience" />
                <select name="type" className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-sm" aria-label="Type de contrat">
                  <option>CDI</option><option>CDD</option><option>STAGE</option><option>ALTERNANCE</option><option>FREELANCE</option>
                </select>
              </div>
              <textarea name="description" className="min-h-28 w-full rounded-xl border border-border bg-surface p-4 text-sm outline-none focus:border-primary" placeholder="Description du poste (20 caractères minimum)" required aria-label="Description du poste" />
              <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" name="remote" /> Télétravail possible</label>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
                <Button type="submit" disabled={create.isPending}>Créer le brouillon</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={tab} onValueChange={(value) => setTab(value as (typeof tabs)[number])}>
          <TabsList>{tabs.map((item) => <TabsTrigger key={item} value={item}>{item}</TabsTrigger>)}</TabsList>
        </Tabs>
        <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Filtrer les offres" className="ml-auto max-w-xs" aria-label="Filtrer les offres" />
      </div>

      {query.isPending && <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"><CardSkeleton /><CardSkeleton /><CardSkeleton /></div>}

      <AnimatePresence mode="wait">
        {!query.isPending && (
          <motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {display.map((job, index) => (
              <motion.div key={job.id + index} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} whileHover={{ y: -4 }}>
                <Card className="h-full p-5 transition-all hover:shadow-md">
                  <div className="flex items-start gap-3">
                    <CompanyLogo initials={job.company_name.slice(0, 2).toUpperCase()} color={["from-violet-500 to-indigo-500", "from-cyan-500 to-blue-600"][index % 2]} />
                    <div className="min-w-0 flex-1"><h2 className="truncate font-semibold">{job.title}</h2><p className="text-xs text-muted">{job.company_name}</p></div>
                    <Badge tone={statusTone(job.status)}>{job.status.replace("_", " ")}</Badge>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                    <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {job.location}</span>
                    <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> {job.employment_type}</span>
                    <span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> {job.applications_count} candidatures</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">{job.required_skills.slice(0, 3).map((tag) => <Badge key={tag} tone="outline">{tag}</Badge>)}</div>
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                    <span className="text-xs text-muted">{job.views_count} vues</span>
                    <div className="flex gap-1">
                      {job.status !== "PENDING_REVIEW" && job.status !== "PUBLISHED" && (
                        <Button variant="ghost" size="sm" onClick={() => action.mutate({ id: job.id, type: "submit" })}>Soumettre</Button>
                      )}
                      {job.status === "PUBLISHED" && (
                        <Button variant="ghost" size="sm" onClick={() => action.mutate({ id: job.id, type: "suspend" })}><PauseCircle className="h-3.5 w-3.5" /> Suspendre</Button>
                      )}
                      {job.status !== "ARCHIVED" && (
                        <Button variant="ghost" size="sm" onClick={() => action.mutate({ id: job.id, type: "archive" })}>Archiver</Button>
                      )}
                      <Button variant="ghost" size="icon" aria-label="Voir l'offre"><ArrowUpRight className="h-4 w-4" /></Button>
                      {job.status === "PENDING_REVIEW" && <CheckCircle2 className="h-4 w-4 text-warning" />}
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
