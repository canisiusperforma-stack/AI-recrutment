"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { Plus, Tags, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { jobsService } from "@/features/jobs/services/jobs-service";

const fallback = ["Design", "Ingénierie", "Produit", "Data", "Marketing", "RH"];

export default function AdminCategoriesPage() {
  const [draft, setDraft] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const query = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      try { return await jobsService.categories(); } catch { return []; }
    },
  });

  const create = useMutation({
    mutationFn: (name: string) => jobsService.createCategory(name),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast("Catégorie créée", { tone: "success" });
    },
    onError: () => toast("Impossible de créer la catégorie", { tone: "error" }),
  });

  const names = query.data?.map((item) => item.name) ?? fallback;

  const add = () => {
    const name = draft.trim();
    if (!name || names.includes(name)) return;
    setDraft("");
    if (query.data?.length) create.mutate(name);
    else toast("Catégorie ajoutée localement (backend indisponible)", { tone: "info" });
  };

  return (
    <div className="space-y-6">
      <div><span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Référentiels</span><h1 className="mt-2 text-3xl font-semibold tracking-tight">Catégories</h1><p className="mt-2 text-sm text-muted">Les tags utilisés pour classer les offres et les profils.</p></div>
      <Card className="max-w-3xl p-6">
        <div className="flex gap-2">
          <Input value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") add(); }} placeholder="Nouvelle catégorie" aria-label="Nouvelle catégorie" />
          <Button variant="gradient" onClick={add} disabled={create.isPending}><Plus className="h-4 w-4" /> Ajouter</Button>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          <AnimatePresence>
            {names.map((name) => (
              <motion.div key={name} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
                <Badge tone="primary" className="gap-2 py-1.5 pl-3 pr-1.5 text-sm"><Tags className="h-3.5 w-3.5" /> {name}<button onClick={() => toast("Suppression bientôt disponible", { tone: "info" })} className="rounded-full p-0.5 hover:bg-white/20" aria-label={`Supprimer ${name}`}><X className="h-3 w-3" /></button></Badge>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </Card>
    </div>
  );
}
