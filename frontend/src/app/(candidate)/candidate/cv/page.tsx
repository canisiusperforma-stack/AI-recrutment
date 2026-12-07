"use client";

import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Download, FileText, Sparkles, Trash2, UploadCloud } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useDocuments } from "@/features/documents/hooks/useDocuments";
import { documentsService } from "@/features/documents/services/documents-service";
import { cn } from "@/lib/utils";

const ACCEPTED = [".pdf", ".docx", ".doc", ".png", ".jpg", ".jpeg"];
const MAX_SIZE = 10 * 1024 * 1024;

export default function CandidateCvPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: documents = [], isPending } = useDocuments();
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const upload = useMutation({
    mutationFn: (file: File) => documentsService.upload(file, "CV", true),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["documents"] });
      toast("CV déposé et analysé", { tone: "success" });
    },
    onError: () => toast("Fichier refusé : format, taille ou contenu invalide", { tone: "error" }),
    onSettled: () => setUploading(false),
  });

  const remove = useMutation({
    mutationFn: documentsService.remove,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["documents"] });
      toast("Document supprimé", { tone: "info" });
    },
  });

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (!ACCEPTED.some((extension) => file.name.toLowerCase().endsWith(extension))) {
      toast("Format non autorisé (PDF, DOCX, DOC, PNG, JPG, JPEG)", { tone: "error" });
      return;
    }
    if (file.size > MAX_SIZE) {
      toast("Le fichier dépasse 10 Mo", { tone: "error" });
      return;
    }
    setUploading(true);
    upload.mutate(file);
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Documents</span>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Mes CV</h1>
        <p className="mt-2 text-sm text-muted">Vos fichiers sont privés, versionnés et prêts pour l&apos;analyse IA.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-3">
          {isPending ? <><Skeleton className="h-24" /><Skeleton className="h-24" /></> : (
            <AnimatePresence initial={false}>
              {documents.map((document, index) => (
                <motion.div key={document.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ delay: index * 0.05 }}>
                  <Card className="flex flex-wrap items-center gap-4 p-4 transition-all hover:shadow-md">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary"><FileText className="h-5 w-5" /></div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold">{document.filename}</p>
                        {document.is_primary && <Badge tone="primary">Principal</Badge>}
                        <Badge tone="outline">v{document.version}</Badge>
                      </div>
                      <p className="text-xs text-muted">{document.type} · {(document.size / 1024).toFixed(0)} Ko · {new Date(document.created_at).toLocaleDateString("fr-FR")}</p>
                    </div>
                    <div className="flex gap-1">
                      <a href={documentsService.downloadUrl(document.id)} target="_blank" rel="noreferrer" aria-label="Télécharger">
                        <Button variant="ghost" size="icon"><Download className="h-4 w-4" /></Button>
                      </a>
                      <Button variant="ghost" size="icon" aria-label="Supprimer" onClick={() => remove.mutate(document.id)}><Trash2 className="h-4 w-4 text-danger" /></Button>
                    </div>
                  </Card>
                </motion.div>
              ))}
              {!documents.length && (
                <Card className="p-10 text-center text-sm text-muted">Aucun document déposé pour le moment.</Card>
              )}
            </AnimatePresence>
          )}
        </div>

        <div className="space-y-4">
          <motion.div
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => { event.preventDefault(); setDragging(false); handleFiles(event.dataTransfer.files); }}
            animate={{ scale: dragging ? 1.02 : 1 }}
            className={cn(
              "flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-colors",
              dragging ? "border-primary bg-primary-soft" : "border-border bg-surface/60",
            )}
          >
            <motion.div animate={{ y: uploading ? [0, -6, 0] : 0 }} transition={{ repeat: uploading ? Infinity : 0, duration: 0.8 }}>
              {uploading ? <UploadCloud className="h-10 w-10 text-primary" /> : <UploadCloud className="h-10 w-10 text-muted" />}
            </motion.div>
            <p className="mt-3 text-sm font-semibold">{uploading ? "Envoi et analyse..." : "Déposer un CV"}</p>
            <p className="mt-1 text-xs text-muted">PDF, DOCX, DOC, PNG, JPG, JPEG · 10 Mo max</p>
            <input ref={inputRef} type="file" className="hidden" accept=".pdf,.docx,.doc,.png,.jpg,.jpeg" onChange={(event) => handleFiles(event.target.files)} />
            <Button variant="outline" size="sm" className="mt-4" onClick={() => inputRef.current?.click()}>Parcourir les fichiers</Button>
          </motion.div>

          <Card className="p-5">
            <div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-primary" /> Analyse IA</div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Les CV déposés sont indexés par notre pipeline RAG. Les compétences détectées alimenteront le matching avec les offres.
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs text-success"><CheckCircle2 className="h-3.5 w-3.5" /> Stockage privé et chiffré</div>
          </Card>
        </div>
      </div>
    </div>
  );
}
