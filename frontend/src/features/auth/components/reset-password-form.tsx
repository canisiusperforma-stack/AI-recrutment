"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  code: z.string().regex(/^\d{6}$/, "Code à 6 chiffres requis"),
  new_password: z
    .string()
    .min(8, "8 caractères minimum")
    .regex(/[a-z]/, "Une minuscule est requise")
    .regex(/[A-Z]/, "Une majuscule est requise")
    .regex(/\d/, "Un chiffre est requis"),
});
type Values = z.infer<typeof schema>;

export function ResetPasswordForm({ initialEmail = "" }: { initialEmail?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: initialEmail, code: "", new_password: "" },
  });

  const onSubmit = async (values: Values) => {
    setError(null);
    try {
      await authService.resetPassword(values.email, values.code, values.new_password);
      router.push("/login");
    } catch (exc) {
      setError(errorMessage(exc));
    }
  };

  return (
    <Card>
      <CardHeader>
        <h1 className="text-lg font-semibold">Nouveau mot de passe</h1>
        <p className="text-sm text-muted">Saisissez le code reçu par email et votre nouveau mot de passe.</p>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <div className="space-y-1">
            <label htmlFor="email" className="text-sm font-medium">Adresse email</label>
            <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
            {form.formState.errors.email && <p className="text-sm text-red-600">{form.formState.errors.email.message}</p>}
          </div>
          <div className="space-y-1">
            <label htmlFor="code" className="text-sm font-medium">Code reçu par email</label>
            <Input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              className="text-center text-xl font-semibold tracking-[0.5em]"
              {...form.register("code")}
            />
            {form.formState.errors.code && <p className="text-sm text-red-600">{form.formState.errors.code.message}</p>}
          </div>
          <div className="space-y-1">
            <label htmlFor="new_password" className="text-sm font-medium">Nouveau mot de passe</label>
            <Input id="new_password" type="password" autoComplete="new-password" {...form.register("new_password")} />
            {form.formState.errors.new_password && <p className="text-sm text-red-600">{form.formState.errors.new_password.message}</p>}
          </div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
            Réinitialiser
          </Button>
        </form>
        <Link href="/login" className="mt-4 block text-sm text-blue-600 hover:underline">Retour à la connexion</Link>
      </CardContent>
    </Card>
  );
}
