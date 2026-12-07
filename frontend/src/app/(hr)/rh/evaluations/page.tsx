"use client";

import { motion } from "motion/react";
import { CheckCircle2, Star, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/controls";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { candidates } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

const criteria = ["Compétences techniques", "Communication", "Culture fit", "Potentiel"];

export default function HrEvaluationsPage() {
  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Décisions</span>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Évaluations</h1>
        <p className="mt-2 text-sm text-muted">Des grilles claires pour des décisions objectives.</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {candidates.slice(0, 4).map((candidate, index) => {
          const score = candidate.score - 4 + index;
          return (
            <motion.div key={candidate.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
              <Card className="h-full">
                <CardHeader className="flex-row items-center gap-3">
                  <Avatar><AvatarFallback className={cn("bg-gradient-to-br text-white", candidate.color)}>{candidate.initials}</AvatarFallback></Avatar>
                  <div className="min-w-0 flex-1"><CardTitle className="truncate">{candidate.name}</CardTitle><p className="text-xs text-muted">{candidate.role}</p></div>
                  <Badge tone={score > 90 ? "success" : "primary"}>{score}/100</Badge>
                </CardHeader>
                <CardContent className="space-y-4">
                  {criteria.map((criterion, i) => (
                    <div key={criterion}>
                      <div className="mb-1.5 flex justify-between text-xs"><span className="text-muted">{criterion}</span><span className="font-medium">{Math.min(5, Math.round((score - i) / 20))}/5</span></div>
                      <Progress value={Math.min(100, score - i * 4)} className="h-1.5" />
                    </div>
                  ))}
                  <div className="flex items-center gap-2 rounded-xl bg-primary-soft p-3 text-xs">
                    <TrendingUp className="h-4 w-4 text-primary" /> Recommandation : <strong className="text-primary">{score > 90 ? "Fortement recommandé" : "Recommandé"}</strong>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1"><Star className="h-3.5 w-3.5" /> Voir le détail</Button>
                    <Button variant="gradient" size="sm" className="flex-1" onClick={() => undefined}><CheckCircle2 className="h-3.5 w-3.5" /> Valider</Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
