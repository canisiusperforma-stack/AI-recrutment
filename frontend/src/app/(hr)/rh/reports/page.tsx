"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Download, FileBarChart, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ApplicationsAreaChart, StageDonut } from "@/components/charts/charts";
import { useToast } from "@/components/ui/toast";

const monthly = [
  { month: "Juin", candidatures: 28, embauches: 6 },
  { month: "Juil.", candidatures: 42, embauches: 9 },
  { month: "Août", candidatures: 35, embauches: 7 },
  { month: "Sept.", candidatures: 58, embauches: 14 },
  { month: "Oct.", candidatures: 64, embauches: 16 },
  { month: "Nov.", candidatures: 81, embauches: 21 },
];

export default function HrReportsPage() {
  const { toast } = useToast();
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState(false);

  const generate = () => {
    setGenerating(true);
    setTimeout(() => { setGenerating(false); setGenerated(true); toast("Rapport généré", { tone: "success" }); }, 1400);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Analyses</span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Rapports & insights</h1>
          <p className="mt-2 text-sm text-muted">Des données claires pour décider plus vite.</p>
        </div>
        <Button variant="gradient" onClick={generate} disabled={generating}>
          <Sparkles className={generating ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
          {generating ? "Génération..." : "Générer un rapport IA"}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-center justify-between"><div><CardTitle>Tendances du recrutement</CardTitle><p className="text-xs text-muted">Candidatures vs embauches</p></div><Badge tone="success">+22 %</Badge></CardHeader>
          <CardContent><ApplicationsAreaChart data={monthly} /></CardContent>
        </Card>
        <Card><CardHeader><CardTitle>Répartition du pipeline</CardTitle></CardHeader><CardContent><StageDonut data={[
          { name: "Nouveaux", value: 86, color: "var(--primary)" },
          { name: "Présélection", value: 52, color: "var(--accent)" },
          { name: "Entretien", value: 31, color: "var(--success)" },
          { name: "Offre", value: 9, color: "var(--warning)" },
        ]} /></CardContent></Card>
      </div>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="border-primary/20 bg-gradient-to-br from-primary-soft to-accent/5">
          <CardHeader className="flex-row items-center justify-between">
            <div className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /><CardTitle>Synthèse IA du mois</CardTitle></div>
            {generated && <Badge tone="success">Généré à l&apos;instant</Badge>}
          </CardHeader>
          <CardContent>
            {generated ? (
              <div className="prose prose-sm max-w-none text-sm leading-relaxed text-muted">
                <p>Le volume de candidatures a augmenté de <strong>22 %</strong> ce mois, porté principalement par les offres techniques. Le taux de transformation entretien → offre s&apos;établit à <strong>29 %</strong>, en progression de 4 points.</p>
                <p className="mt-3">Recommandation : automatiser la présélection sur les offres à fort volume afin de réduire le délai de première réponse.</p>
              </div>
            ) : (
              <p className="text-sm text-muted">Générez une synthèse automatique de votre activité de recrutement, avec les tendances et recommandations clés.</p>
            )}
            <Button variant="outline" size="sm" className="mt-5" onClick={() => toast("Export lancé", { tone: "info" })}><Download className="h-3.5 w-3.5" /> Exporter en PDF</Button>
          </CardContent>
        </Card>
      </motion.div>

      <div className="grid gap-4 md:grid-cols-3">
        {["Rapport de pipeline", "Analyse des entretiens", "Performance des offres"].map((item, index) => (
          <motion.div key={item} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.07 }}>
            <Card className="flex items-center gap-4 p-5 transition-all hover:shadow-md"><FileBarChart className="h-8 w-8 text-primary" /><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{item}</p><p className="text-xs text-muted">Mis à jour aujourd&apos;hui</p></div><Button variant="ghost" size="icon"><Download className="h-4 w-4" /></Button></Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
