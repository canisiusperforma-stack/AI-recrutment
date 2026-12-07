"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  Share2,
  Sparkles,
  Users,
} from "lucide-react";
import { FadeIn } from "@/components/motion/fade-in";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/ui/loading-state";
import { CompanyLogo } from "@/components/shared/company-logo";
import { JobCard } from "./job-card";
import { useJobBySlug, usePublicJobs } from "../hooks/useJobs";
import { toDemoJob } from "../lib/normalize";
import { jobs as demoJobs } from "@/lib/demo-data";

export function JobDetailView({ slug }: { slug: string }) {
  const { data: job, isPending } = useJobBySlug(slug);
  const { data: related = [] } = usePublicJobs({ page: 1, page_size: 3 });

  if (isPending) return <LoadingState label="Chargement de l'offre..." />;

  if (!job) {
    const fallback = demoJobs.find((item) => item.id === slug) ?? demoJobs[0];
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <p className="text-lg font-semibold">{fallback.title}</p>
        <p className="mt-2 text-sm text-muted">Le détail complet sera disponible quand le backend sera lancé.</p>
        <Link href="/jobs" className={`${buttonClasses("outline", "sm")} mt-5`}>Retour aux offres</Link>
      </div>
    );
  }

  const salary = job.salary;
  const salaryText =
    salary.min && salary.max
      ? `${Math.round(salary.min / 1000)}–${Math.round(salary.max / 1000)} k€`
      : "Selon profil";
  const demo = toDemoJob(job);
  const similar = related.filter((item) => item.id !== job.slug).slice(0, 3);
  const items = similar.length ? similar : demoJobs.slice(0, 3);

  return (
    <main className="surface-gradient min-h-screen">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Link href="/jobs" className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-primary">
          <ArrowLeft className="h-4 w-4" /> Retour aux offres
        </Link>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-6">
            <FadeIn className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-start gap-5">
                <CompanyLogo initials={demo.logo} color={demo.color} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="success">{job.status === "PUBLISHED" ? "Recrutement en cours" : job.status}</Badge>
                    <Badge tone="outline">{demo.posted}</Badge>
                  </div>
                  <h1 className="mt-3 text-3xl font-semibold tracking-tight">{job.title}</h1>
                  <p className="mt-1 text-muted">{job.company_name}</p>
                </div>
                <div className="flex gap-2">
                  <button className="flex h-10 w-10 items-center justify-center rounded-xl border border-border hover:bg-surface-muted" aria-label="Partager"><Share2 className="h-4 w-4" /></button>
                  <button className="flex h-10 w-10 items-center justify-center rounded-xl border border-border hover:bg-surface-muted" aria-label="Enregistrer"><Bookmark className="h-4 w-4" /></button>
                </div>
              </div>
              <div className="mt-7 flex flex-wrap gap-3 text-sm">
                {[
                  { icon: MapPin, label: job.location },
                  { icon: Clock3, label: job.employment_type },
                  { icon: Users, label: job.remote ? "Télétravail possible" : "Sur site" },
                  { icon: CalendarDays, label: `${job.experience_years} ans d'expérience` },
                ].map((item) => (
                  <span key={item.label} className="inline-flex items-center gap-2 rounded-xl bg-surface-muted px-3 py-2 text-xs text-muted">
                    <item.icon className="h-4 w-4 text-primary" /> {item.label}
                  </span>
                ))}
              </div>
              <div className="hairline my-7" />
              <div className="space-y-6 text-sm leading-relaxed">
                <div>
                  <h2 className="mb-2 text-lg font-semibold">Le poste</h2>
                  <p className="text-muted">{job.description}</p>
                </div>
                {job.responsibilities.length > 0 && (
                  <div>
                    <h2 className="mb-2 text-lg font-semibold">Vos missions</h2>
                    <ul className="space-y-2 text-muted">
                      {job.responsibilities.map((item) => (
                        <li key={item} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {item}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div>
                  <h2 className="mb-3 text-lg font-semibold">Compétences recherchées</h2>
                  <div className="flex flex-wrap gap-2">{job.required_skills.map((tag) => <Badge key={tag} tone="primary">{tag}</Badge>)}</div>
                </div>
                {job.education_level && (
                  <div><h2 className="mb-2 text-lg font-semibold">Niveau d&apos;études</h2><p className="text-muted">{job.education_level}</p></div>
                )}
              </div>
            </FadeIn>

            <div>
              <h2 className="mb-4 text-lg font-semibold">Offres similaires</h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {items.map((item, index) => <JobCard key={`${item.id}-${index}`} job={item} index={index} />)}
              </div>
            </div>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <FadeIn delay={0.1} className="rounded-2xl border border-border bg-surface p-6 shadow-md">
              <p className="text-xs font-medium uppercase tracking-wider text-muted">Rémunération</p>
              <p className="mt-2 text-2xl font-semibold">{salaryText}</p>
              <p className="text-xs text-muted">Brut annuel · selon expérience</p>
              {job.closes_at && (
                <p className="mt-3 text-xs text-muted">Candidature jusqu&apos;au {new Date(job.closes_at).toLocaleDateString("fr-FR")}</p>
              )}
              <Link href={`/jobs/${job.slug}/apply`} className={`${buttonClasses("gradient", "lg")} mt-6 w-full`}>
                Postuler maintenant <ArrowRight className="h-4 w-4" />
              </Link>
              <p className="mt-3 text-center text-xs text-muted">Candidature en 2 minutes · sans CV requis</p>
            </FadeIn>
            <Card>
              <CardHeader><CardTitle className="text-sm">Pourquoi cette offre ?</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-xs text-muted">
                {["Compétences techniques alignées", "Localisation compatible", "Culture d'équipe similaire"].map((item) => (
                  <p key={item} className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-success" /> {item}</p>
                ))}
                <p className="flex items-center gap-2 pt-2"><Sparkles className="h-3.5 w-3.5 text-primary" /> {job.views_count} vues</p>
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>
    </main>
  );
}
