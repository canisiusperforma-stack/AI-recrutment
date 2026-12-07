"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api-error";
import { authService } from "../services/auth-service";

const schema = z.object({
  email: z.string().min(1, "Email requis").regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Email invalide"),
});
type Values = z.infer<typeof schema>;

export function ForgotPasswordForm() {
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: Values) => {
    setError(null);
    try {
      await authService.forgotPassword(values.email);
      setSent(true);
    } catch (exc) {
      setError(errorMessage(exc));
    }
  };

  return (
    <Card>
      <CardHeader>
        <h1 className="text-lg font-semibold">Mot de passe oublié</h1>
        <p className="text-sm text-slate-500">Nous vous enverrons un code à 6 chiffres.</p>
      </CardHeader>
      <CardContent>
        {sent ? (
          <div className="space-y-3 text-sm">
            <p>Si ce compte existe, un code a été envoyé à <strong>{form.getValues("email")}</strong>.</p>
            <p className="text-slate-500">En développement sans SMTP, le code est affiché dans les logs du backend.</p>
            <Link href="/login" className="text-blue-600 hover:underline">Retour à la connexion</Link>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <div className="space-y-1">
              <label htmlFor="email" className="text-sm font-medium">Adresse email</label>
              <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
              {form.formState.errors.email && <p className="text-sm text-red-600">{form.formState.errors.email.message}</p>}
            </div>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
              Envoyer le lien
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
