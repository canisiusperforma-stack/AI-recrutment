"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, CheckCircle2, FileText, Loader2, Paperclip, UploadCloud } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { useToast } from "@/components/ui/toast";
import { useSession } from "@/features/auth/hooks/useSession";
import { useJobBySlug } from "@/features/jobs/hooks/useJobs";
import { CompanyLogo } from "@/components/shared/company-logo";
import { useDocuments } from "@/features/documents/hooks/useDocuments";
import { documentsService } from "@/features/documents/services/documents-service";
import { applicationsService } from "../services/applications-service";

const MIME_HINT = "PDF, DOCX, DOC, PNG, JPG ou JPEG — 10 Mo maximum";

export function ApplyForm({ slug }: { slug: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { status } = useSession();
  const { data: job, isPending } = useJobBySlug(slug);
  const { data: documents = [] } = useDocuments();

  const [cvId, setCvId] = useState("");
  const [newCv, setNewCv] = useState<File | null>(null);
  const [coverText, setCoverText] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [extraFiles, setExtraFiles] = useState<File[]>([]);
  const [step, setStep] = useState<"idle" | "upload" | "submit">("idle");

  const uploadFiles = async () => {
    setStep("upload");
    let finalCvId = cvId;
    if (newCv) {
      finalCvId = (await documentsService.upload(newCv, "CV", true)).id;
    }
    let coverId: string | null = null;
    if (coverFile) {
      coverId = (await documentsService.upload(coverFile, "COVER_LETTER")).id;
    }
    const extraIds: string[] = [];
    for (const file of extraFiles) {
      extraIds.push((await documentsService.upload(file, "OTHER")).id);
    }
    return { finalCvId, coverId, extraIds };
  };

  const submit = useMutation({
    mutationFn: async () => {
      if (!job) throw new Error("Offre introuvable");
      const { finalCvId, coverId, extraIds } = await uploadFiles();
      if (!finalCvId) throw new Error("Sélectionnez ou déposez un CV");
      return applicationsService.apply({
        job_id: job.id,
        cv_document_id: finalCvId,
        cover_letter_document_id: coverId,
        cover_letter_text: coverText || null,
        additional_document_ids: extraIds,
      });
    },
    onSuccess: (application) => {
      void queryClient.invalidateQueries({ queryKey: ["applications"] });
      void queryClient.invalidateQueries({ queryKey: ["documents"] });
      toast("Candidature envoyée", { tone: "success" });
      router.push(`/candidate/applications/${application.id}`);
    },
    onError: (error) => toast(error instanceof Error ? error.message : "Échec de l'envoi", { tone: "error" }),
    onSettled: () => setStep("idle"),
  });

  if (status === "unauthenticated") {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <CardContent className="space-y-4 p-8">
          <p className="text-lg font-semibold">Connectez-vous pour postuler</p>
          <p className="text-sm text-muted">Votre candidature sera associée à votre compte candidat.</p>
          <Link href={`/login?next=/jobs/${slug}/apply`} className={buttonClasses("gradient", "md")}>
            Se connecter
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (isPending) return <LoadingState label="Chargement de l'offre..." />;
  if (!job) return <ErrorState title="Offre introuvable" />;

  const cvs = documents.filter((document) => document.type === "CV");

  return (
    <main className="surface-gradient min-h-screen">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Link href={`/jobs/${slug}`} className="inline-flex items-center gap-2 text-sm text-muted hover:text-primary">
          <ArrowLeft className="h-4 w-4" /> Retour à l&apos;offre
        </Link>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Votre candidature</CardTitle>
              <p className="text-sm text-muted">Quelques informations et vos documents suffisent.</p>
            </CardHeader>
            <CardContent className="space-y-6">
              <section className="space-y-3">
                <div className="flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-white">1</span><h3 className="font-semibold">Votre CV</h3></div>
                {cvs.length > 0 && (
                  <div className="space-y-2">
                    {cvs.map((document) => (
                      <label key={document.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition-colors ${cvId === document.id ? "border-primary bg-primary-soft" : "border-border hover:bg-surface-muted"}`}>
                        <input type="radio" name="cv" checked={cvId === document.id} onChange={() => { setCvId(document.id); setNewCv(null); }} />
                        <FileText className="h-4 w-4 text-primary" />
                        <span className="flex-1">{document.filename}</span>
                        <Badge tone="outline">v{document.version}</Badge>
                      </label>
                    ))}
                  </div>
                )}
                <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed p-5 text-center text-sm text-muted hover:border-primary/50">
                  <UploadCloud className="h-6 w-6 text-primary" />
                  <span className="font-medium text-foreground">Ou déposer un nouveau CV</span>
                  <span className="text-xs">{MIME_HINT}</span>
                  <input type="file" className="hidden" accept=".pdf,.docx,.doc,.png,.jpg,.jpeg" onChange={(event) => { const file = event.target.files?.[0]; if (file) { setNewCv(file); setCvId(""); } }} />
                  {newCv && <Badge tone="primary">{newCv.name}</Badge>}
                </label>
              </section>

              <section className="space-y-2">
                <div className="flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-white">2</span><h3 className="font-semibold">Lettre de motivation</h3></div>
                <textarea
                  value={coverText}
                  onChange={(event) => setCoverText(event.target.value)}
                  placeholder="Présentez votre motivation en quelques lignes..."
                  className="min-h-32 w-full rounded-xl border border-border bg-surface p-4 text-sm outline-none focus:border-primary"
                  maxLength={3000}
                  aria-label="Lettre de motivation"
                />
                <label className="flex items-center gap-2 text-sm text-muted">
                  <Paperclip className="h-4 w-4" /> Joindre une lettre de motivation (optionnel)
                  <input type="file" className="text-xs" accept=".pdf,.docx,.doc,.png,.jpg,.jpeg" onChange={(event) => setCoverFile(event.target.files?.[0] ?? null)} />
                </label>
                {coverFile && <p className="text-xs text-primary">{coverFile.name}</p>}
              </section>

              <section className="space-y-2">
                <div className="flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-white">3</span><h3 className="font-semibold">Documents complémentaires</h3></div>
                <input type="file" multiple className="w-full text-xs" accept=".pdf,.docx,.doc,.png,.jpg,.jpeg" onChange={(event) => setExtraFiles(Array.from(event.target.files ?? []))} aria-label="Documents complémentaires" />
                {extraFiles.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">{extraFiles.map((file) => <Badge key={file.name} tone="outline">{file.name}</Badge>)}</div>
                )}
              </section>

              {submit.isError && <ErrorState error={submit.error} />}
              <Button
                variant="gradient"
                size="lg"
                className="w-full"
                disabled={submit.isPending}
                onClick={() => submit.mutate()}
              >
                {submit.isPending ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> {step === "upload" ? "Envoi des documents..." : "Envoi de la candidature..."}</>
                ) : (
                  <><CheckCircle2 className="h-4 w-4" /> Envoyer ma candidature</>
                )}
              </Button>
              <p className="text-center text-xs text-muted">Vos documents sont stockés de manière privée et chiffrée.</p>
            </CardContent>
          </Card>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <Card className="p-5">
              <div className="flex items-start gap-3">
                <CompanyLogo initials={job.company_name.slice(0, 2).toUpperCase()} color="from-violet-500 to-indigo-500" />
                <div><p className="font-semibold">{job.title}</p><p className="text-xs text-muted">{job.company_name}</p></div>
              </div>
              <div className="mt-4 space-y-2 text-xs text-muted">
                <p>{job.location} · {job.employment_type}</p>
                {job.salary?.min && <p>À partir de {Math.round(job.salary.min / 1000)} k€</p>}
              </div>
            </Card>
            <AnimatePresence>
              {step !== "idle" && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <Card className="border-primary/20 bg-primary-soft/50 p-5 text-sm">
                    <p className="font-semibold">Traitement en cours</p>
                    <p className="mt-1 text-muted">{step === "upload" ? "Envoi sécurisé de vos documents..." : "Enregistrement de votre candidature..."}</p>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </aside>
        </div>
      </div>
    </main>
  );
}
