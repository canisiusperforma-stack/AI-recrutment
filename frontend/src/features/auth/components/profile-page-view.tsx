"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  BadgeCheck, BriefcaseBusiness, Camera, Edit3, Globe, Link2, Mail, MapPin,
  Phone, Save, Shield, Upload, User, X,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api-error";
import { ROLE_LABELS } from "@/lib/roles";
import { useSession } from "../hooks/useSession";
import { authService } from "../services/auth-service";
import { ChangePasswordForm } from "./change-password-form";

const schema = z.object({
  first_name: z.string().min(1, "Prénom requis").max(100),
  last_name: z.string().min(1, "Nom requis").max(100),
  phone: z.string().max(30).optional(),
  phone_number: z.string().max(30).optional(),
  location: z.string().max(150).optional(),
  headline: z.string().max(200).optional(),
  bio: z.string().max(2000).optional(),
  linkedin_url: z.string().max(300).optional(),
});
type Values = z.infer<typeof schema>;

function InfoRow({ icon: Icon, label, value, href }: { icon: React.ElementType; label: string; value?: string | null; href?: string | null }) {
  const content = value || <span className="text-muted/60">Non renseigné</span>;
  return (
    <div className="flex items-start gap-3 rounded-xl p-3 transition-colors hover:bg-surface-muted/60">
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        {href && value ? (
          <a href={href} target="_blank" rel="noreferrer" className="mt-0.5 block text-sm font-medium text-primary underline-offset-4 hover:underline break-words">{value}</a>
        ) : (
          <p className="mt-0.5 text-sm font-medium break-words">{content}</p>
        )}
      </div>
    </div>
  );
}

export function ProfilePageView() {
  const { user, hydrate } = useSession();
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarMessage, setAvatarMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { first_name: "", last_name: "", phone: "", phone_number: "", location: "", headline: "", bio: "", linkedin_url: "" },
  });

  useEffect(() => {
    if (user) {
      form.reset({
        first_name: user.first_name ?? "",
        last_name: user.last_name ?? "",
        phone: user.phone_number ?? "",
        phone_number: user.phone_number ?? "",
        location: user.location ?? "",
        headline: user.headline ?? "",
        bio: user.bio ?? "",
        linkedin_url: user.linkedin_url ?? "",
      });
    }
  }, [user, form]);

  const onSubmit = async (values: Values) => {
    setError(null); setMessage(null);
    try {
      await authService.updateProfile({
        ...values,
        phone: values.phone || values.phone_number,
        phone_number: values.phone_number || values.phone,
        summary: values.bio,
      });
      await hydrate();
      setMessage("Profil mis à jour avec succès.");
      setEditing(false);
    } catch (exc) {
      setError(errorMessage(exc));
    }
  };

  const onAvatarChange = async (file: File | null) => {
    if (!file) return;
    setAvatarMessage(null);
    setError(null);
    setAvatarUploading(true);
    try {
      await authService.uploadAvatar(file);
      await hydrate();
      setAvatarMessage("Photo de profil mise à jour.");
    } catch (exc) {
      setError(errorMessage(exc));
    } finally {
      setAvatarUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const initials = `${user?.first_name?.[0] ?? user?.email?.[0] ?? "U"}${user?.last_name?.[0] ?? ""}`.toUpperCase();
  const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(" ") || "Utilisateur";
  const avatarUrl = user?.avatar_url;

  const completionItems = [
    { label: "Photo", ok: !!user?.avatar_url },
    { label: "Nom", ok: !!(user?.first_name && user?.last_name) },
    { label: "Titre", ok: !!user?.headline },
    { label: "Bio", ok: !!user?.bio },
    { label: "Localisation", ok: !!user?.location },
    { label: "Contact", ok: !!user?.phone_number },
    { label: "Lien pro", ok: !!user?.linkedin_url },
  ];
  const completion = Math.round((completionItems.filter((i) => i.ok).length / completionItems.length) * 100);

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Mon compte</span>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Profil</h1>
        <p className="mt-2 text-sm text-muted">Gérez vos informations personnelles et la sécurité de votre compte.</p>
      </div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="overflow-hidden">
          <div className="relative h-36 bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.25),transparent_45%)]" />
          </div>
          <CardContent className="relative px-6 pb-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                <div className="-mt-14 relative">
                  <Avatar className="h-28 w-28 border-4 border-surface shadow-xl">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt={fullName} className="h-full w-full object-cover" />
                    ) : (
                      <AvatarFallback className="bg-gradient-to-br from-violet-500 to-indigo-600 text-2xl font-semibold text-white">
                        {initials}
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full bg-surface shadow border border-border text-muted hover:text-primary transition-colors"
                    aria-label="Changer la photo de profil"
                    title="Changer la photo"
                  >
                    <Camera className="h-4 w-4" />
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => onAvatarChange(e.target.files?.[0] ?? null)}
                  />
                </div>
                <div className="pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-2xl font-semibold tracking-tight">{fullName}</h2>
                    {user?.is_email_verified && <BadgeCheck className="h-5 w-5 text-primary" />}
                  </div>
                  <p className="mt-1 text-sm text-muted">{user?.headline || "Ajoutez un titre professionnel pour valoriser votre profil."}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge tone="primary">{user ? ROLE_LABELS[user.role] : "Utilisateur"}</Badge>
                    <Badge tone={user?.is_email_verified ? "success" : "warning"}>
                      {user?.is_email_verified ? "Email vérifié" : "Email non vérifié"}
                    </Badge>
                    {user?.location && <Badge tone="outline"><MapPin className="mr-1 h-3 w-3" />{user.location}</Badge>}
                  </div>
                  {avatarUploading && <p className="mt-2 text-xs text-primary">Import de la photo...</p>}
                  {avatarMessage && <p className="mt-2 text-xs text-green-600">{avatarMessage}</p>}
                </div>
              </div>
              <Button variant={editing ? "outline" : "gradient"} onClick={() => { setEditing((v) => !v); setMessage(null); setError(null); }}>
                {editing ? <><X className="h-4 w-4" /> Annuler</> : <><Edit3 className="h-4 w-4" /> Modifier le profil</>}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          <AnimatePresence mode="wait">
            {editing ? (
              <motion.div key="edit" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                <Card>
                  <CardHeader>
                    <CardTitle>Modifier mes informations</CardTitle>
                    <p className="text-sm text-muted">Mettez à jour votre profil pour une meilleure expérience.</p>
                  </CardHeader>
                  <CardContent>
                    <form className="grid gap-4 sm:grid-cols-2" onSubmit={form.handleSubmit(onSubmit)} noValidate>
                      <div className="space-y-1.5 sm:col-span-2">
                        <label className="text-sm font-medium">Photo de profil</label>
                        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-border bg-surface-muted/40 p-4">
                          <Avatar className="h-14 w-14 border border-border">
                            {avatarUrl ? (
                              <img src={avatarUrl} alt={fullName} className="h-full w-full object-cover" />
                            ) : (
                              <AvatarFallback className="bg-primary-soft text-primary">{initials}</AvatarFallback>
                            )}
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium">Importer une nouvelle photo</p>
                            <p className="text-xs text-muted">JPG, PNG ou WEBP — 10 Mo max.</p>
                          </div>
                          <Button type="button" variant="outline" onClick={() => fileRef.current?.click()} disabled={avatarUploading}>
                            <Upload className="h-4 w-4" /> {avatarUploading ? "Import..." : "Parcourir"}
                          </Button>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium" htmlFor="first_name">Prénom</label>
                        <Input id="first_name" {...form.register("first_name")} />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium" htmlFor="last_name">Nom</label>
                        <Input id="last_name" {...form.register("last_name")} />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium" htmlFor="headline">Titre professionnel</label>
                        <Input id="headline" placeholder="Ex: Développeur Full Stack" {...form.register("headline")} />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium" htmlFor="location">Localisation</label>
                        <Input id="location" placeholder="Ex: Casablanca, Maroc" {...form.register("location")} />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium" htmlFor="phone">Téléphone</label>
                        <Input id="phone" placeholder="+212..." {...form.register("phone")} />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium" htmlFor="linkedin_url">LinkedIn / Portfolio</label>
                        <Input id="linkedin_url" placeholder="https://linkedin.com/in/..." {...form.register("linkedin_url")} />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <label className="text-sm font-medium" htmlFor="bio">Bio</label>
                        <textarea id="bio" rows={4} className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-primary" placeholder="Parlez de votre parcours, vos objectifs..." {...form.register("bio")} />
                      </div>
                      {error && <p role="alert" className="text-sm text-red-500 sm:col-span-2">{error}</p>}
                      {message && <p className="text-sm text-green-600 sm:col-span-2">{message}</p>}
                      <div className="sm:col-span-2 flex gap-2">
                        <Button type="submit" disabled={form.formState.isSubmitting}><Save className="h-4 w-4" /> {form.formState.isSubmitting ? "Enregistrement..." : "Enregistrer"}</Button>
                        <Button type="button" variant="outline" onClick={() => setEditing(false)}>Annuler</Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              </motion.div>
            ) : (
              <motion.div key="view" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
                <Card>
                  <CardHeader><CardTitle>À propos</CardTitle></CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted whitespace-pre-wrap">
                      {user?.bio || "Aucune bio pour le moment. Ajoutez une description pour présenter votre parcours, vos compétences et vos objectifs."}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle>Informations personnelles</CardTitle></CardHeader>
                  <CardContent className="grid gap-1 sm:grid-cols-2">
                    <InfoRow icon={User} label="Nom complet" value={fullName} />
                    <InfoRow icon={Mail} label="Email" value={user?.email} />
                    <InfoRow icon={Phone} label="Téléphone" value={user?.phone_number} />
                    <InfoRow icon={MapPin} label="Localisation" value={user?.location} />
                    <InfoRow icon={BriefcaseBusiness} label="Titre professionnel" value={user?.headline} />
                    <InfoRow icon={Link2} label="LinkedIn / Portfolio" value={user?.linkedin_url} href={user?.linkedin_url} />
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <CardTitle>Complétude du profil</CardTitle>
                  <p className="mt-1 text-sm text-muted">Un profil complet améliore la confiance et le matching.</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-semibold text-primary">{completion}%</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-2.5 overflow-hidden rounded-full bg-surface-muted">
                <motion.div initial={{ width: 0 }} animate={{ width: `${completion}%` }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="h-full rounded-full bg-gradient-to-r from-violet-600 to-indigo-500" />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {completionItems.map((item) => (
                  <span key={item.label} className={`rounded-full px-3 py-1 text-xs font-medium ${item.ok ? "bg-primary-soft text-primary" : "bg-surface-muted text-muted"}`}>
                    {item.ok ? "✓ " : "• "}{item.label}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Compte</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-surface-muted/60 p-4">
                <div className="flex items-center gap-3"><Shield className="h-4 w-4 text-primary" /><div><p className="text-sm font-medium">Rôle</p><p className="text-xs text-muted">Défini par l&apos;administration</p></div></div>
                <Badge tone="primary">{user ? ROLE_LABELS[user.role] : "—"}</Badge>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-surface-muted/60 p-4">
                <div className="flex items-center gap-3"><BadgeCheck className="h-4 w-4 text-primary" /><div><p className="text-sm font-medium">Vérification email</p><p className="text-xs text-muted">{user?.email}</p></div></div>
                <Badge tone={user?.is_email_verified ? "success" : "warning"}>{user?.is_email_verified ? "Vérifié" : "À vérifier"}</Badge>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-surface-muted/60 p-4">
                <div className="flex items-center gap-3"><Globe className="h-4 w-4 text-primary" /><div><p className="text-sm font-medium">Visibilité</p><p className="text-xs text-muted">Profil utilisé pour le matching IA</p></div></div>
                <Badge tone="outline">Actif</Badge>
              </div>
            </CardContent>
          </Card>

          <ChangePasswordForm />
        </div>
      </div>
    </div>
  );
}
