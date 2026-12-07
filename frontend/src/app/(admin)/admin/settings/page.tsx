"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Bell, Globe, Lock, Save, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/controls";
import { useToast } from "@/components/ui/toast";

export default function AdminSettingsPage() {
  const { toast } = useToast();
  const [flags, setFlags] = useState({ emails: true, notifications: true, maintenance: false, mfa: true });

  const sections = [
    { icon: Globe, title: "Général", description: "Nom de la plateforme, langue et fuseau horaire." },
    { icon: Bell, title: "Notifications", description: "Canaux et fréquence des notifications envoyées aux utilisateurs." },
    { icon: Lock, title: "Sécurité", description: "Durée des sessions, MFA et politique des mots de passe." },
    { icon: ShieldCheck, title: "Confidentialité", description: "Rétention des données et conformité RGPD." },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Plateforme</span><h1 className="mt-2 text-3xl font-semibold tracking-tight">Configuration</h1><p className="mt-2 text-sm text-muted">Ajustez le comportement global de la plateforme.</p></div>
        <Button variant="gradient" onClick={() => toast("Configuration enregistrée", { tone: "success" })}><Save className="h-4 w-4" /> Enregistrer</Button>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {sections.map((section, index) => (
          <motion.div key={section.title} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
            <Card className="h-full">
              <CardHeader className="flex-row items-center gap-3"><div className="rounded-xl bg-primary-soft p-2.5 text-primary"><section.icon className="h-5 w-5" /></div><div><CardTitle className="text-sm">{section.title}</CardTitle><p className="text-xs text-muted">{section.description}</p></div></CardHeader>
              <CardContent className="space-y-3">
                {index === 0 && <><Input defaultValue="AI Recruitment Platform" aria-label="Nom de la plateforme" /><Input defaultValue="Français" aria-label="Langue" /></>}
                {index === 1 && <><SettingToggle label="Emails transactionnels" checked={flags.emails} onChange={(value) => setFlags((current) => ({ ...current, emails: value }))} /><SettingToggle label="Notifications internes" checked={flags.notifications} onChange={(value) => setFlags((current) => ({ ...current, notifications: value }))} /></>}
                {index === 2 && <><SettingToggle label="Double authentification" checked={flags.mfa} onChange={(value) => setFlags((current) => ({ ...current, mfa: value }))} /><Input defaultValue="15 minutes" aria-label="Durée de session" /></>}
                {index === 3 && <><SettingToggle label="Mode maintenance" checked={flags.maintenance} onChange={(value) => setFlags((current) => ({ ...current, maintenance: value }))} /><Badge tone="success">Conformité RGPD active</Badge></>}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function SettingToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <div className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5"><span className="text-sm">{label}</span><Switch checked={checked} onCheckedChange={onChange} aria-label={label} /></div>;
}
