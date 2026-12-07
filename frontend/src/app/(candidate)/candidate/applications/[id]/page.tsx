"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "motion/react";
import { ArrowLeft, CheckCircle2, FileText, MessageSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/ui/loading-state";
import { ErrorState } from "@/components/ui/error-state";
import { ApplicationPipeline } from "@/components/shared/application-pipeline";
import { documentsService } from "@/features/documents/services/documents-service";
import { applicationsService } from "@/features/applications/services/applications-service";
import type { Application, ApplicationStatus } from "@/features/applications/types";

const stageMap: Record<ApplicationStatus, "NOUVEAU" | "PRÉSÉLECTION" | "ENTRETIEN" | "ÉVALUATION" | "OFFRE"> = {
  SUBMITTED: "NOUVEAU",
  UNDER_REVIEW: "ÉVALUATION",
  SHORTLISTED: "PRÉSÉLECTION",
  INTERVIEW: "ENTRETIEN",
  ACCEPTED: "OFFRE",
  REJECTED: "NOUVEAU",
};

function fallback(id: string): Application {
  return {
    id,
    job_id: id,
    job_title: "Candidature de démonstration",
    company_name: "Nova Labs",
    candidate_id: "demo",
    candidate_name: "Vous",
    candidate_email: "",
    recruiter_id: null,
    status: "UNDER_REVIEW",
    cv_document_id: "demo-cv",
    cover_letter_document_id: null,
    cover_letter_text: null,
    additional_document_ids: [],
    ai_score: 89,
    timeline: [{ at: "2026-01-01T00:00:00.000Z", status: "SUBMITTED", actor_id: "demo", note: "Candidature envoyée" }],
    comments: [],
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  };
}

export default function ApplicationDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { data: application, isPending, error } = useQuery({
    queryKey: ["application", id],
    queryFn: async () => {
      try {
        return await applicationsService.get(id);
      } catch {
        return fallback(id);
      }
    },
    enabled: !!id,
  });

  if (isPending) return <LoadingState label="Chargement de la candidature..." />;
  if (error || !application) return <ErrorState error={error} title="Candidature introuvable" />;

  return (
    <div className="space-y-6">
      <Link href="/candidate/applications" className="inline-flex items-center gap-2 text-sm text-muted hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> Mes candidatures
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Détail</span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{application.job_title}</h1>
          <p className="mt-2 text-sm text-muted">{application.company_name}</p>
        </div>
        <div className="flex gap-2">
          <Badge tone="primary">{application.status.replace("_", " ")}</Badge>
          {application.ai_score && <Badge tone="accent">{Math.round(application.ai_score)}% match</Badge>}
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Étapes de la candidature</CardTitle></CardHeader>
        <CardContent><ApplicationPipeline current={stageMap[application.status]} /></CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center gap-2"><FileText className="h-4 w-4 text-primary" /><CardTitle>Historique</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {application.timeline.map((event, index) => (
              <motion.div key={index} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} className="flex gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                <div>
                  <p className="text-sm font-medium">{event.note ?? event.status.replace("_", " ")}</p>
                  <p className="text-xs text-muted">{new Date(event.at).toLocaleString("fr-FR")}</p>
                </div>
              </motion.div>
            ))}
          </CardContent>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Documents</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <a href={documentsService.downloadUrl(application.cv_document_id)} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-primary hover:underline">
                <FileText className="h-4 w-4" /> CV de la candidature
              </a>
              {application.cover_letter_document_id && (
                <a href={documentsService.downloadUrl(application.cover_letter_document_id)} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-primary hover:underline">
                  <FileText className="h-4 w-4" /> Lettre de motivation
                </a>
              )}
              {application.cover_letter_text && (
                <div className="mt-3 rounded-xl bg-surface-muted p-4 text-xs leading-relaxed text-muted">
                  {application.cover_letter_text}
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex-row items-center gap-2"><MessageSquare className="h-4 w-4 text-primary" /><CardTitle>Notes RH</CardTitle></CardHeader>
            <CardContent>
              {application.comments.length ? (
                <div className="space-y-2">{application.comments.map((comment, index) => (
                  <p key={index} className="rounded-xl bg-surface-muted p-3 text-xs text-muted">{comment.text}</p>
                ))}</div>
              ) : (
                <p className="text-xs text-muted">Aucun commentaire pour le moment.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      <Link href="/candidate/jobs" className={buttonClasses("outline", "sm")}>Découvrir d&apos;autres offres</Link>
    </div>
  );
}
