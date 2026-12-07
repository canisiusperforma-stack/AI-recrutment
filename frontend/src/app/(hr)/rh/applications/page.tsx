"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { Brain, CheckCircle2, Eye, FileText, Mail, MessageSquare, Sparkles, XCircle } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardSkeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/overlays";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/components/ui/toast";
import { useApplications } from "@/features/applications/hooks/useApplications";
import { applicationsService } from "@/features/applications/services/applications-service";
import { aiService, type MatchResult } from "@/features/ai/services/ai-service";
import { documentsService } from "@/features/documents/services/documents-service";
import type { Application, ApplicationStatus } from "@/features/applications/types";
import { cn } from "@/lib/utils";

const statuses: ApplicationStatus[] = ["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW", "ACCEPTED", "REJECTED"];
const tones: Record<ApplicationStatus, BadgeTone> = {
  SUBMITTED: "info", UNDER_REVIEW: "primary", SHORTLISTED: "accent", INTERVIEW: "warning", ACCEPTED: "success", REJECTED: "danger",
};

function AiPanel({ application }: { application: Application }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const match = useQuery({
    queryKey: ["match", application.id],
    queryFn: () => aiService.getMatch(application.id),
  });
  const run = useMutation({
    mutationFn: () => aiService.matchApplication(application.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["match", application.id] });
      void queryClient.invalidateQueries({ queryKey: ["applications"] });
      toast("Analyse IA mise à jour", { tone: "success" });
    },
    onError: () => toast("Analyse IA indisponible pour le moment", { tone: "error" }),
  });
  const result = (run.data ?? match.data) as MatchResult | undefined;
  const explanation = result?.explanation;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">Score de matching explicable</p>
          <p className="text-xs text-muted">Aide à la décision uniquement — aucun rejet automatique.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => run.mutate()} disabled={run.isPending}>
          <Sparkles className="h-4 w-4" /> {run.isPending ? "Analyse..." : "Calculer / actualiser"}
        </Button>
      </div>

      {explanation ? (
        <>
          <div className="rounded-xl border border-border bg-surface-muted/40 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary font-semibold">
                {Math.round(explanation.score)}%
              </div>
              <div>
                <p className="text-sm font-medium">{explanation.recommendation}</p>
                <p className="text-xs text-muted">{explanation.summary}</p>
              </div>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-border p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-success">Points forts</p>
              <ul className="mt-2 space-y-1 text-xs text-muted">
                {(explanation.strengths.length ? explanation.strengths : ["Aucun point fort détecté"]).map((item) => <li key={item}>• {item}</li>)}
              </ul>
            </div>
            <div className="rounded-xl border border-border p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-warning">Points à vérifier</p>
              <ul className="mt-2 space-y-1 text-xs text-muted">
                {(explanation.gaps.length ? explanation.gaps : ["Aucun écart majeur détecté"]).map((item) => <li key={item}>• {item}</li>)}
              </ul>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <p className="text-xs font-medium">Compétences correspondantes</p>
              <div className="mt-2 flex flex-wrap gap-1">{explanation.matched_skills.map((s) => <Badge key={s} tone="success">{s}</Badge>)}{!explanation.matched_skills.length && <span className="text-xs text-muted">Aucune</span>}</div>
            </div>
            <div>
              <p className="text-xs font-medium">Compétences manquantes / non détectées</p>
              <div className="mt-2 flex flex-wrap gap-1">{explanation.missing_skills.map((s) => <Badge key={s} tone="warning">{s}</Badge>)}{!explanation.missing_skills.length && <span className="text-xs text-muted">Aucune</span>}</div>
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">
          Aucun résultat IA pour le moment. Lancez le calcul pour obtenir un score explicable.
        </div>
      )}
    </div>
  );
}

export default function HrApplicationsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [status, setStatus] = useState<ApplicationStatus | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [commentFor, setCommentFor] = useState<Application | null>(null);
  const [comment, setComment] = useState("");

  const { data: items = [], isPending } = useApplications(status === "ALL" ? {} : { status, q: search || undefined });
  const filtered = search
    ? items.filter((item) => `${item.candidate_name} ${item.job_title}`.toLowerCase().includes(search.toLowerCase()))
    : items;

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["applications"] });
  const changeStatus = useMutation({
    mutationFn: ({ id, next }: { id: string; next: ApplicationStatus }) => applicationsService.changeStatus(id, next),
    onSuccess: (_, variables) => { invalidate(); toast(`Statut mis à jour : ${variables.next}`, { tone: "success" }); },
    onError: () => toast("Transition non autorisée", { tone: "error" }),
  });
  const addComment = useMutation({
    mutationFn: () => applicationsService.addComment(commentFor!.id, comment),
    onSuccess: () => { invalidate(); setCommentFor(null); setComment(""); toast("Commentaire ajouté", { tone: "success" }); },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Pipeline</span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Candidatures reçues</h1>
          <p className="mt-2 text-sm text-muted">Évaluez, présélectionnez et avancez vos candidats avec une aide IA explicable.</p>
        </div>
        <Badge tone="primary">{filtered.length} candidatures</Badge>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface p-3">
        <div className="flex min-w-56 flex-1 items-center gap-2 rounded-xl border border-border bg-surface-muted/50 px-3">
          <Input className="h-9 border-0 bg-transparent px-0 shadow-none focus:ring-0" placeholder="Rechercher un candidat..." value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Rechercher un candidat" />
        </div>
        <button onClick={() => setStatus("ALL")} className={cn("rounded-lg px-3 py-2 text-xs font-medium", status === "ALL" ? "bg-primary text-white" : "bg-surface-muted text-muted")}>Toutes</button>
        {statuses.map((item) => (
          <button key={item} onClick={() => setStatus(item)} className={cn("rounded-lg px-3 py-2 text-xs font-medium", status === item ? "bg-primary text-white" : "bg-surface-muted text-muted hover:text-foreground")}>
            {item.replace("_", " ")}
          </button>
        ))}
      </div>

      {isPending ? <div className="space-y-3"><CardSkeleton /><CardSkeleton /></div> : (
        <Card className="overflow-hidden">
          <AnimatePresence initial={false}>
            {filtered.map((item, index) => (
              <motion.div key={item.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: index * 0.03 }} className="flex flex-wrap items-center gap-4 border-b border-border px-5 py-4 last:border-0">
                <Avatar><AvatarFallback className="bg-gradient-to-br from-violet-500 to-indigo-500 text-white">{item.candidate_name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{item.candidate_name}</p>
                  <p className="truncate text-xs text-muted">{item.job_title} · {item.company_name}</p>
                </div>
                <Badge tone={tones[item.status]}>{item.status.replace("_", " ")}</Badge>
                {typeof item.ai_score === "number" && <Badge tone="primary">{Math.round(item.ai_score)}% IA</Badge>}
                <div className="flex flex-wrap justify-end gap-1">
                  <Dialog>
                    <DialogTrigger asChild><Button variant="ghost" size="icon" aria-label="Analyse IA"><Brain className="h-4 w-4" /></Button></DialogTrigger>
                    <DialogContent className="max-w-3xl">
                      <DialogHeader>
                        <DialogTitle>Analyse IA — {item.candidate_name}</DialogTitle>
                        <DialogDescription>{item.job_title} · {item.company_name}</DialogDescription>
                      </DialogHeader>
                      <AiPanel application={item} />
                    </DialogContent>
                  </Dialog>
                  <a href={documentsService.downloadUrl(item.cv_document_id)} target="_blank" rel="noreferrer" aria-label="Voir le CV"><Button variant="ghost" size="icon"><FileText className="h-4 w-4" /></Button></a>
                  <Button variant="ghost" size="icon" aria-label="Contacter"><Mail className="h-4 w-4" /></Button>
                  <Dialog>
                    <DialogTrigger asChild><Button variant="ghost" size="icon" onClick={() => setCommentFor(item)} aria-label="Commenter"><MessageSquare className="h-4 w-4" /></Button></DialogTrigger>
                    <DialogContent>
                      <DialogHeader><DialogTitle>Commentaire interne</DialogTitle><DialogDescription>Visible uniquement par l&apos;équipe RH.</DialogDescription></DialogHeader>
                      <textarea value={comment} onChange={(event) => setComment(event.target.value)} className="min-h-28 w-full rounded-xl border border-border bg-surface p-4 text-sm" placeholder="Votre note..." />
                      <Button onClick={() => addComment.mutate()} disabled={!comment.trim()}>Ajouter</Button>
                    </DialogContent>
                  </Dialog>
                  {item.status === "SUBMITTED" && <Button variant="outline" size="sm" onClick={() => changeStatus.mutate({ id: item.id, next: "UNDER_REVIEW" })}><Eye className="h-3.5 w-3.5" /> Étudier</Button>}
                  {["UNDER_REVIEW", "SHORTLISTED"].includes(item.status) && (
                    <Button variant="outline" size="sm" onClick={() => changeStatus.mutate({ id: item.id, next: "SHORTLISTED" })}><CheckCircle2 className="h-3.5 w-3.5" /> Présélectionner</Button>
                  )}
                  {!["ACCEPTED", "REJECTED"].includes(item.status) && (
                    <Button variant="ghost" size="icon" onClick={() => changeStatus.mutate({ id: item.id, next: "REJECTED" })} aria-label="Refuser"><XCircle className="h-4 w-4 text-danger" /></Button>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </Card>
      )}
    </div>
  );
}
