"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCheck, FileText, MessageCircle, Sparkles, Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/controls";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const items = [
  { id: 1, icon: Video, title: "Entretien vidéo confirmé", body: "Demain à 10:00 avec Nova Labs", time: "Il y a 12 min", unread: true, tone: "primary" },
  { id: 2, icon: MessageCircle, title: "Nouveau message", body: "Camille Moreau vous a écrit", time: "Il y a 1 h", unread: true, tone: "accent" },
  { id: 3, icon: Sparkles, title: "Nouveau match", body: "Une offre correspond à 94 % à votre profil", time: "Il y a 3 h", unread: false, tone: "success" },
  { id: 4, icon: FileText, title: "CV analysé", body: "Votre score de profil a augmenté de 6 %", time: "Hier", unread: false, tone: "warning" },
] as const;

export default function CandidateNotificationsPage() {
  const [filter, setFilter] = useState("Toutes");
  const [read, setRead] = useState<number[]>([]);
  const { toast } = useToast();

  const visible = items.filter((item) => (filter === "Non lues" ? item.unread && !read.includes(item.id) : true));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Centre de notifications</span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Notifications</h1>
        </div>
        <div className="flex items-center gap-2">
          <Tabs value={filter} onValueChange={setFilter}>
            <TabsList><TabsTrigger value="Toutes">Toutes</TabsTrigger><TabsTrigger value="Non lues">Non lues</TabsTrigger></TabsList>
          </Tabs>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setRead(items.map((item) => item.id));
              toast("Tout est marqué comme lu", { tone: "success" });
            }}
          >
            <CheckCheck className="h-3.5 w-3.5" /> Tout lire
          </Button>
        </div>
      </div>

      <div className="mx-auto max-w-4xl space-y-3">
        <AnimatePresence initial={false}>
          {visible.map((item, index) => {
            const unread = item.unread && !read.includes(item.id);
            return (
              <motion.div key={item.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }} transition={{ delay: index * 0.05 }}>
                <Card className={cn("flex items-start gap-4 p-5 transition-all hover:shadow-md", unread && "border-primary/30 bg-primary-soft/30")}>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary"><item.icon className="h-5 w-5" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">{item.title}</p>
                      {unread && <Badge tone="primary">Nouveau</Badge>}
                    </div>
                    <p className="mt-1 text-sm text-muted">{item.body}</p>
                    <p className="mt-2 text-xs text-muted/70">{item.time}</p>
                  </div>
                  {unread && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setRead((current) => [...current, item.id])}
                    >
                      Marquer lu
                    </Button>
                  )}
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {!visible.length && <Card className="p-10 text-center text-sm text-muted">Aucune notification dans cette catégorie.</Card>}
      </div>
    </div>
  );
}
