"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, CheckCircle2, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api-error";
import { homeFor } from "@/lib/roles";
import { useSession } from "../hooks/useSession";

const schema = z.object({
  email: z.string().min(1, "Email requis").regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Email invalide"),
  password: z.string().min(1, "Mot de passe requis"),
});

type Values = z.infer<typeof schema>;

export function LoginForm() {
  const router = useRouter();
  const { login } = useSession();
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });

  const onSubmit = async (values: Values) => {
    setError(null);
    try {
      const user = await login(values);
      router.push(homeFor(user.role));
    } catch (exc) {
      setError(errorMessage(exc));
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Formulaire (gauche) */}
      <motion.div
        initial={{ opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col justify-center bg-background px-6 py-12 sm:px-12 lg:px-16 xl:px-24"
      >
        <div className="mx-auto w-full max-w-md">
          <div className="flex items-center justify-between gap-4">
            <Link href="/" className="inline-flex items-center gap-2 font-semibold">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
                <BriefcaseBusiness className="h-4 w-4" />
              </div>
              <span>AI Recruitment</span>
            </Link>
            <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground">
              <ArrowLeft className="h-4 w-4" />
              Retour au site
            </Link>
          </div>

          <div className="mt-10">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Connexion</span>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Bon retour parmi nous</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Accédez à votre espace pour suivre vos candidatures, échanger avec les recruteurs et piloter vos recrutements.
            </p>
          </div>

          <form className="mt-8 space-y-5" onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-sm font-medium">Adresse email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input id="email" type="email" autoComplete="email" placeholder="vous@exemple.com" className="pl-10" {...form.register("email")} />
              </div>
              {form.formState.errors.email && <p className="text-sm text-red-500">{form.formState.errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-medium">Mot de passe</label>
                <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">Mot de passe oublié ?</Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="????????" className="pl-10 pr-10" {...form.register("password")} />
                <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground" aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {form.formState.errors.password && <p className="text-sm text-red-500">{form.formState.errors.password.message}</p>}
            </div>

            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">{error}</p>}

            <Button type="submit" variant="gradient" className="h-11 w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Connexion..." : "Se connecter"}
              {!form.formState.isSubmitting && <ArrowRight className="h-4 w-4" />}
            </Button>
          </form>

          <p className="mt-8 text-sm text-muted">
            Pas encore de compte ?{" "}
            <Link href="/register" className="font-medium text-primary hover:underline">Créer un compte candidat</Link>
          </p>
        </div>
      </motion.div>

      {/* Panneau visuel (droite) */}
      <motion.div
        initial={{ opacity: 0, scale: 1.02 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="relative hidden overflow-hidden lg:block"
      >
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1600&q=80')] bg-cover bg-center" />
        <div className="absolute inset-0 bg-gradient-to-br from-violet-950/90 via-indigo-950/80 to-slate-950/90" />
        <div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
          <Link href="/" className="inline-flex items-center gap-2 self-start text-white/90">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
              <BriefcaseBusiness className="h-4 w-4" />
            </div>
            <span className="font-semibold">AI Recruitment</span>
          </Link>

          <div className="max-w-lg">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.6 }}>
              <p className="text-sm font-medium uppercase tracking-[0.2em] text-violet-200">Plateforme intelligente</p>
              <h2 className="mt-4 text-4xl font-semibold leading-tight text-white xl:text-5xl">
                Recrutez plus vite. <span className="text-violet-300">Postulez mieux.</span>
              </h2>
              <p className="mt-5 text-base leading-relaxed text-white/75">
                Une expérience fluide pour les candidats et les recruteurs, avec matching IA, messagerie temps réel et suivi transparent.
              </p>
            </motion.div>

            <div className="mt-10 space-y-4">
              {[
                "Suivi de candidatures en temps réel",
                "Matching IA explicable et équitable",
                "Messagerie & appels intégrés",
              ].map((item, i) => (
                <motion.div key={item} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.1 }} className="flex items-center gap-3 text-sm text-white/85">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15">
                    <CheckCircle2 className="h-3.5 w-3.5 text-violet-200" />
                  </div>
                  {item}
                </motion.div>
              ))}
            </div>
          </div>

          <p className="text-xs text-white/50"> 2026 AI Recruitment Platform</p>
        </div>
      </motion.div>
    </div>
  );
}
