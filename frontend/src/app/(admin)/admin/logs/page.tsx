"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Download, Search, ShieldCheck } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/controls";
import { useToast } from "@/components/ui/toast";
import { activityLogs } from "@/lib/demo-data";

const filters = ["Tous", "Sécurité", "Métier", "Système"] as const;
const expanded = [
  ...activityLogs,
  { id: "l5", actor: "rh.martin@novalabs.io", action: "interview.schedule", target: "Yanis Bernier", time: "09:12", tone: "info" as const },
  { id: "l6", actor: "admin@novalabs.io", action: "user.suspend", target: "candidate-42@example.com", time: "Hier", tone: "warning" as const },
  { id: "l7", actor: "system", action: "mcp.tool_call", target: "search_candidates", time: "Hier", tone: "primary" as const },
];

export default function AdminLogsPage() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("Tous");
  const [query, setQuery] = useState("");
  const { toast } = useToast();

  const items = useMemo(() => expanded.filter((item) => {
    const matches = `${item.actor} ${item.action} ${item.target}`.toLowerCase().includes(query.toLowerCase());
    if (!matches) return false;
    if (filter === "Sécurité") return item.action.includes("user") || item.action.includes("settings");
    if (filter === "Métier") return item.action.includes("application") || item.action.includes("interview");
    if (filter === "Système") return item.actor === "system";
    return true;
  }), [filter, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Audit</span><h1 className="mt-2 text-3xl font-semibold tracking-tight">Journaux d&apos;activité</h1><p className="mt-2 text-sm text-muted">Toutes les actions sensibles sont tracées et horodatées.</p></div>
        <Button variant="outline" onClick={() => toast("Export CSV lancé", { tone: "info" })}><Download className="h-4 w-4" /> Exporter</Button>
      </div>

      <div className="flex flex-wrap gap-3 rounded-2xl border border-border bg-surface p-3">
        <Tabs value={filter} onValueChange={(value) => setFilter(value as (typeof filters)[number])}><TabsList>{filters.map((item) => <TabsTrigger key={item} value={item}>{item}</TabsTrigger>)}</TabsList></Tabs>
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-border px-3 min-w-56"><Search className="h-4 w-4 text-muted" /><Input className="h-9 border-0 bg-transparent px-0 shadow-none focus:ring-0" placeholder="Rechercher dans les journaux..." value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Rechercher dans les journaux" /></div>
      </div>

      <Card className="overflow-hidden">
        <div className="hidden grid-cols-[2fr_1.5fr_1fr_100px] gap-4 border-b border-border bg-surface-muted/40 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted md:grid"><span>Action</span><span>Acteur</span><span>Cible</span><span>Horodatage</span></div>
        <AnimatePresence initial={false}>
          {items.map((item, index) => (
            <motion.div key={item.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: index * 0.03 }} className="grid gap-2 border-b border-border px-5 py-4 last:border-0 md:grid-cols-[2fr_1.5fr_1fr_100px] md:items-center md:gap-4">
              <div className="flex items-center gap-2"><Badge tone={item.tone as BadgeTone}>{item.action}</Badge></div>
              <p className="truncate text-xs text-muted">{item.actor}</p>
              <p className="truncate text-xs">{item.target}</p>
              <p className="text-xs text-muted">{item.time}</p>
            </motion.div>
          ))}
        </AnimatePresence>
      </Card>
      <p className="flex items-center gap-2 text-xs text-muted"><ShieldCheck className="h-3.5 w-3.5 text-success" /> Rétention des journaux : 180 jours · chiffrement au repos activé.</p>
    </div>
  );
}
