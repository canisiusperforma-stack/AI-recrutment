"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { motion } from "motion/react";
import { ArrowRight, BriefcaseBusiness, CheckCircle2, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api-error";
import { useSession } from "../hooks/useSession";

const schema = z.object({
  first_name: z.string().min(1, "Pr?nom requis").max(100),
  last_name: z.string().min(1, "Nom requis").max(100),
  email: z.string().min(1, "Email requis").regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Email invalide"),
  password: z
    .string()
    .min(8, "8 caract?res minimum")
    .regex(/[a-z]/, "Une minuscule est requise")
    .regex(/[A-Z]/, "Une majuscule est requise")
    .regex(/\d/, "Un chiffre est requis"),
});

type Values = z.infer<typeof schema>;

export function RegisterForm() {
  const { register: registerUser } = useSession();
  const [error, setError] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { first_name: "", last_name: "", email: "", password: "" },
  });

  const onSubmit = async (values: Values) => {
    setError(null);
    try {
      const user = await registerUser(values);
      setRegisteredEmail(user.email);
    } catch (exc) {
      setError(errorMessage(exc));
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Panneau visuel (gauche) */}
      <motion.div
        initial={{ opacity: 0, scale: 1.02 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="relative hidden overflow-hidden lg:block"
      >
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=1600&q=80')] bg-cover bg-center" />
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-950/90 via-violet-950/80 to-slate-950/90" />
        <div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
          <Link href="/" className="inline-flex items-center gap-2 self-start text-white/90">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
              <BriefcaseBusiness className="h-4 w-4" />
            </div>
            <span className="font-semibold">AI Recruitment</span>
          </Link>

          <div className="max-w-lg">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.6 }}>
              <p className="text-sm font-medium uppercase tracking-[0.2em] text-violet-200">Bienvenue</p>
              <h2 className="mt-4 text-4xl font-semibold leading-tight text-white xl:text-5xl">
                Donnez un nouvel élan <span className="text-violet-300">à votre carriére.</span>
              </h2>
              <p className="mt-5 text-base leading-relaxed text-white/75">
                Créez votre profil, découvrez des offres pertinentes et suivez chaque candidature dans un espace clair et moderne.
              </p>
            </motion.div>

            <div className="mt-10 space-y-4">
              {[
                "Profil candidat enrichi et s?curis?",
                "Recommandations d'offres adapt?es",
                "Suivi transparent de vos candidatures",
              ].map((item, i) => (
                <motion.div key={item} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.1 }} className="flex items-center gap-3 text-sm text-white/85">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15">
                    <CheckCircle2 className="h-3.5 w-3.5 text-violet-200" />
                  </div>
                  {item}
                </motion.div>
              ))}
            </div>
          </div>

          <p className="text-xs text-white/50">? 2026 AI Recruitment Platform</p>
        </div>
      </motion.div>

      {/* Formulaire (droite) */}
      <motion.div
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col justify-center bg-background px-6 py-12 sm:px-12 lg:px-16 xl:px-24"
      >
        <div className="mx-auto w-full max-w-md">
          <Link href="/" className="inline-flex items-center gap-2 font-semibold">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
              <BriefcaseBusiness className="h-4 w-4" />
            </div>
            <span>AI Recruitment</span>
          </Link>

          {registeredEmail ? (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-10">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                <Mail className="h-5 w-5" />
              </div>
              <h1 className="mt-5 text-3xl font-semibold tracking-tight">V?rifiez votre email</h1>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Un code à 6 chiffres a été envoyé à <strong className="text-foreground">{registeredEmail}</strong>. Saisissez-le dans les 15 minutes pour activer votre compte.
              </p>
              <p className="mt-2 text-xs text-muted">En développement sans SMTP, le code est visible dans les logs du backend.</p>
              <Button asChild variant="gradient" className="mt-8 h-11 w-full">
                <Link href={`/verify-email?email=${encodeURIComponent(registeredEmail)}`}>
                  Saisir mon code <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </motion.div>
          ) : (
            <>
              <div className="mt-10">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Inscription</span>
                <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Créez votre compte</h1>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  Rejoignez la plateforme et accédez à des opportunités adaptées à votre profil.
                </p>
              </div>

              <form className="mt-8 space-y-5" onSubmit={form.handleSubmit(onSubmit)} noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="first_name" className="text-sm font-medium">Prénom</label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                      <Input id="first_name" autoComplete="given-name" placeholder="Prénom" className="pl-10" {...form.register("first_name")} />
                    </div>
                    {form.formState.errors.first_name && <p className="text-sm text-red-500">{form.formState.errors.first_name.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="last_name" className="text-sm font-medium">Nom</label>
                    <Input id="last_name" autoComplete="family-name" placeholder="Nom" {...form.register("last_name")} />
                    {form.formState.errors.last_name && <p className="text-sm text-red-500">{form.formState.errors.last_name.message}</p>}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="email" className="text-sm font-medium">Adresse email</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                    <Input id="email" type="email" autoComplete="email" placeholder="vous@exemple.com" className="pl-10" {...form.register("email")} />
                  </div>
                  {form.formState.errors.email && <p className="text-sm text-red-500">{form.formState.errors.email.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="password" className="text-sm font-medium">Mot de passe</label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                    <Input id="password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="8 caractéres minimum" className="pl-10 pr-10" {...form.register("password")} />
                    <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground" aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}>
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {form.formState.errors.password && <p className="text-sm text-red-500">{form.formState.errors.password.message}</p>}
                </div>

                {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">{error}</p>}

                <Button type="submit" variant="gradient" className="h-11 w-full" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? "Cr?ation..." : "Cr?er mon compte"}
                  {!form.formState.isSubmitting && <ArrowRight className="h-4 w-4" />}
                </Button>
              </form>

              <p className="mt-8 text-sm text-muted">
                Déjà inscrit ?{" "}
                <Link href="/login" className="font-medium text-primary hover:underline">Se connecter</Link>
              </p>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
