"use client";

import { motion } from "motion/react";
import { Mail, ShieldCheck, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/components/ui/toast";

const accounts = [
  { name: "Marie Martin", email: "marie.martin@novalabs.io", initials: "MM", color: "from-violet-500 to-indigo-500", status: "Active", offers: 6 },
  { name: "Thomas Roy", email: "thomas.roy@orbis.ai", initials: "TR", color: "from-cyan-500 to-blue-600", status: "Active", offers: 4 },
  { name: "Sophie Laurent", email: "sophie.laurent@halo.fr", initials: "SL", color: "from-amber-500 to-orange-600", status: "Suspendue", offers: 2 },
];

export default function AdminRhAccountsPage() {
  const { toast } = useToast();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Équipes</span><h1 className="mt-2 text-3xl font-semibold tracking-tight">Comptes RH</h1><p className="mt-2 text-sm text-muted">Supervisez les recruteurs de la plateforme.</p></div>
        <Button variant="gradient" onClick={() => toast("Invitation envoyée", { tone: "success" })}><UserPlus className="h-4 w-4" /> Inviter un RH</Button>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {accounts.map((account, index) => (
          <motion.div key={account.email} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }} whileHover={{ y: -4 }}>
            <Card className="p-5">
              <div className="flex items-center gap-3">
                <Avatar><AvatarFallback className={`bg-gradient-to-br text-white ${account.color}`}>{account.initials}</AvatarFallback></Avatar>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{account.name}</p><p className="truncate text-xs text-muted">{account.email}</p></div>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                <Badge tone={account.status === "Active" ? "success" : "warning"}>{account.status}</Badge>
                <span className="text-xs text-muted">{account.offers} offres</span>
              </div>
              <div className="mt-4 flex gap-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => toast("Email envoyé", { tone: "success" })}><Mail className="h-3.5 w-3.5" /> Contacter</Button>
                <Button variant="ghost" size="sm" className="flex-1" onClick={() => toast("Permissions ouvertes", { tone: "info" })}><ShieldCheck className="h-3.5 w-3.5" /> Droits</Button>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
