"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { MapPin, Plus, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/overlays";
import { CompanyLogo } from "@/components/shared/company-logo";
import { useToast } from "@/components/ui/toast";
import { jobs } from "@/lib/demo-data";

export default function AdminCompaniesPage() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const companies = jobs.map((job) => ({ name: job.company, logo: job.logo, color: job.color, city: job.location.split(",")[0] }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Organisation</span><h1 className="mt-2 text-3xl font-semibold tracking-tight">Entreprises</h1><p className="mt-2 text-sm text-muted">Gérez les organisations de la plateforme.</p></div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button variant="gradient"><Plus className="h-4 w-4" /> Ajouter une entreprise</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Nouvelle entreprise</DialogTitle></DialogHeader>
            <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); setOpen(false); toast("Entreprise créée", { tone: "success" }); }}>
              <Input placeholder="Nom de l'entreprise" required aria-label="Nom de l'entreprise" />
              <Input placeholder="Ville" aria-label="Ville" />
              <Button type="submit" className="w-full">Créer</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {companies.map((company, index) => (
          <motion.div key={company.name} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} whileHover={{ y: -4 }}>
            <Card className="p-5 transition-all hover:shadow-md">
              <div className="flex items-center gap-3"><CompanyLogo initials={company.logo} color={company.color} /><div className="min-w-0 flex-1"><p className="truncate font-semibold">{company.name}</p><p className="flex items-center gap-1 text-xs text-muted"><MapPin className="h-3 w-3" /> {company.city}</p></div><Badge tone="success">Active</Badge></div>
              <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs text-muted"><span className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> {12 + index * 4} membres</span><Button variant="ghost" size="sm">Gérer</Button></div>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
