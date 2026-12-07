"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { CalendarDays, Clock3, MapPin, Plus, Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/overlays";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useApplications } from "@/features/applications/hooks/useApplications";
import { applicationsService } from "@/features/applications/services/applications-service";
import type { Interview } from "@/features/applications/types";

export default function HrInterviewsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const interviews = useQuery<Interview[]>({
    queryKey: ["interviews"],
    queryFn: async () => {
      try { return await applicationsService.interviews(); } catch { return []; }
    },
  });
  const { data: applications = [] } = useApplications();

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["interviews"] });
  };

  const schedule = useMutation({
    mutationFn: applicationsService.scheduleInterview,
    onSuccess: () => { setOpen(false); invalidate(); toast("Entretien planifié", { tone: "success" }); },
    onError: () => toast("Impossible de planifier l'entretien", { tone: "error" }),
  });

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => applicationsService.setInterviewStatus(id, status),
    onSuccess: invalidate,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Planning</span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Entretiens</h1>
          <p className="mt-2 text-sm text-muted">Organisez et suivez vos entretiens sans friction.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button variant="gradient"><Plus className="h-4 w-4" /> Planifier</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Nouvel entretien</DialogTitle></DialogHeader>
            <form className="space-y-4" onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              schedule.mutate({
                application_id: String(data.get("application")),
                type: String(data.get("type") || "VIDEO"),
                scheduled_at: new Date(String(data.get("when"))).toISOString(),
                duration_min: Number(data.get("duration") || 45),
                location: String(data.get("location") || ""),
              });
            }}>
              <select name="application" className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-sm" required aria-label="Candidature">
                <option value="">Choisir une candidature</option>
                {applications.map((item) => <option key={item.id} value={item.id}>{item.candidate_name} — {item.job_title}</option>)}
              </select>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input name="when" type="datetime-local" required aria-label="Date et heure" />
                <Input name="duration" type="number" defaultValue={45} min={15} max={240} aria-label="Durée en minutes" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <select name="type" className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-sm" aria-label="Type d'entretien">
                  <option value="VIDEO">Visioconférence</option><option value="PHONE">Téléphone</option><option value="ONSITE">Sur site</option>
                </select>
                <Input name="location" placeholder="Lieu ou lien" aria-label="Lieu" />
              </div>
              <Button type="submit" className="w-full" disabled={schedule.isPending}>Planifier</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div><CardTitle>Planning</CardTitle><p className="text-xs text-muted">{interviews.data?.length ?? 0} entretiens</p></div>
          <Badge tone="primary">Synchronisé</Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          {interviews.data?.length ? interviews.data.map((interview, index) => (
            <motion.div key={interview.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} className="flex flex-wrap items-center gap-4 rounded-xl border border-border p-4">
              <div className="w-14 text-center">
                <p className="text-sm font-semibold">{new Date(interview.scheduled_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</p>
                <p className="text-[10px] text-muted">{new Date(interview.scheduled_at).toLocaleDateString("fr-FR")}</p>
              </div>
              <div className="h-10 w-0.5 rounded-full bg-primary" />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-sm font-medium"><Video className="h-4 w-4 text-primary" /> {interview.type}</p>
                <p className="flex items-center gap-2 text-xs text-muted"><Clock3 className="h-3.5 w-3.5" /> {interview.duration_min} min {interview.location && <><MapPin className="ml-2 h-3.5 w-3.5" /> {interview.location}</>}</p>
              </div>
              <Badge tone={interview.status === "SCHEDULED" ? "success" : interview.status === "CANCELLED" ? "danger" : "neutral"}>{interview.status}</Badge>
              {interview.status === "SCHEDULED" && (
                <>
                  <Button variant="outline" size="sm" onClick={() => setStatus.mutate({ id: interview.id, status: "COMPLETED" })}>Terminer</Button>
                  <Button variant="ghost" size="sm" onClick={() => setStatus.mutate({ id: interview.id, status: "CANCELLED" })}>Annuler</Button>
                </>
              )}
              <CalendarDays className="h-4 w-4 text-muted" />
            </motion.div>
          )) : <p className="py-8 text-center text-sm text-muted">Aucun entretien planifié.</p>}
        </CardContent>
      </Card>
    </div>
  );
}
