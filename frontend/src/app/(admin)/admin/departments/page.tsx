"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ChevronRight, Plus, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { jobsService } from "@/features/jobs/services/jobs-service";

const fallback = [
  { name: "Direction générale", parent: "Nova Labs", members: 6 },
  { name: "Produit & Design", parent: "Nova Labs", members: 14 },
  { name: "Ingénierie", parent: "Nova Labs", members: 32 },
  { name: "Talent & Culture", parent: "Nova Labs", members: 8 },
];

export default function AdminDepartmentsPage() {
  const { toast } = useToast();
  const query = useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      try { return await jobsService.departments(); } catch { return []; }
    },
  });

  const items = query.data?.length
    ? query.data.map((item) => ({ name: item.name, parent: "Organisation", members: 0 }))
    : fallback;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Organisation</span><h1 className="mt-2 text-3xl font-semibold tracking-tight">Départements</h1><p className="mt-2 text-sm text-muted">Structurez vos équipes et leurs responsables.</p></div>
        <Button variant="gradient" onClick={() => toast("Formulaire de création bientôt connecté", { tone: "info" })}><Plus className="h-4 w-4" /> Nouveau département</Button>
      </div>
      <Card className="max-w-4xl overflow-hidden">
        {items.map((item, index) => (
          <motion.div key={item.name} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} className="flex items-center gap-4 border-b border-border px-5 py-4 last:border-0 hover:bg-surface-muted/50">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary"><Users className="h-4 w-4" /></div>
            <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{item.name}</p><p className="text-xs text-muted">{item.parent}</p></div>
            <Badge tone="outline">{item.members} membres</Badge>
            <ChevronRight className="h-4 w-4 text-muted" />
          </motion.div>
        ))}
      </Card>
    </div>
  );
}
