"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Bot, Cpu, DollarSign, Gauge, Server, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";
import { StatCard } from "@/components/shared/stat-card";
import { StageBarChart } from "@/components/charts/charts";
import { useToast } from "@/components/ui/toast";

const services = [
  { name: "Matching IA", detail: "Scoring des candidatures", enabled: true },
  { name: "Assistant RAG", detail: "Recherche documentaire contextuelle", enabled: true },
  { name: "Serveurs MCP", detail: "Outils métier pour l'agent", enabled: true },
  { name: "Génération de rapports", detail: "Synthèses automatiques", enabled: false },
];

export default function AdminAiSupervisionPage() {
  const { toast } = useToast();
  const [flags, setFlags] = useState(() => Object.fromEntries(services.map((item) => [item.name, item.enabled])));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Intelligence artificielle</span><h1 className="mt-2 text-3xl font-semibold tracking-tight">Supervision des services IA</h1><p className="mt-2 text-sm text-muted">Performance, coûts et gouvernance de vos agents.</p></div>
        <Badge tone="success" className="gap-1.5"><span className="h-2 w-2 animate-pulse rounded-full bg-success" /> 3 services actifs</Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Appels / jour" value={8640} icon={Bot} trend={18} index={0} />
        <StatCard label="Latence moyenne" value={1240} suffix=" ms" icon={Gauge} trend={-8} tone="accent" index={1} />
        <StatCard label="Coût mensuel" value={428} suffix=" €" icon={DollarSign} trend={5} tone="warning" index={2} />
        <StatCard label="Précision RAG" value={94} suffix="%" icon={Sparkles} trend={3} tone="success" index={3} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader><CardTitle>Appels par outil MCP</CardTitle></CardHeader>
          <CardContent><StageBarChart data={[
            { stage: "search_jobs", value: 2840 },
            { stage: "get_cv", value: 1920 },
            { stage: "match", value: 1680 },
            { stage: "schedule", value: 940 },
            { stage: "notify", value: 620 },
          ]} /></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-center gap-2"><Server className="h-4 w-4 text-primary" /><CardTitle>Configuration des services</CardTitle></CardHeader>
          <CardContent className="space-y-1">
            {services.map((service, index) => (
              <motion.div key={service.name} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} className="flex items-center gap-3 rounded-xl p-3 hover:bg-surface-muted">
                <Cpu className="h-4 w-4 text-muted" />
                <div className="min-w-0 flex-1"><p className="text-sm font-medium">{service.name}</p><p className="text-xs text-muted">{service.detail}</p></div>
                <Switch
                  checked={flags[service.name]}
                  onCheckedChange={(checked) => {
                    setFlags((current) => ({ ...current, [service.name]: checked }));
                    toast(`${service.name} ${checked ? "activé" : "désactivé"}`, { tone: checked ? "success" : "info" });
                  }}
                  aria-label={`Activer ${service.name}`}
                />
              </motion.div>
            ))}
            <Button variant="outline" className="mt-4 w-full" onClick={() => toast("Configuration enregistrée", { tone: "success" })}>Enregistrer la configuration</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
