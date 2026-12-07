"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api-error";
import { useSession } from "../hooks/useSession";
import { authService } from "../services/auth-service";

const schema = z
  .object({
    current_password: z.string().min(1, "Mot de passe actuel requis"),
    new_password: z
      .string()
      .min(8, "8 caractères minimum")
      .regex(/[a-z]/, "Une minuscule est requise")
      .regex(/[A-Z]/, "Une majuscule est requise")
      .regex(/\d/, "Un chiffre est requis"),
  })
  .refine((values) => values.current_password !== values.new_password, {
    message: "Le nouveau mot de passe doit être différent",
    path: ["new_password"],
  });
type Values = z.infer<typeof schema>;

export function ChangePasswordForm() {
  const { logout } = useSession();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { current_password: "", new_password: "" },
  });

  const onSubmit = async (values: Values) => {
    setError(null);
    try {
      await authService.changePassword(values.current_password, values.new_password);
      setDone(true);
    } catch (exc) {
      setError(errorMessage(exc));
    }
  };

  return (
    <Card>
      <CardHeader><h1 className="text-lg font-semibold">Modifier le mot de passe</h1></CardHeader>
      <CardContent>
        {done ? (
          <div className="space-y-3 text-sm">
            <p className="text-green-600">Mot de passe modifié. Toutes les sessions ont été révoquées.</p>
            <Button onClick={logout}>Se reconnecter</Button>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <div className="space-y-1">
              <label htmlFor="current_password" className="text-sm font-medium">Mot de passe actuel</label>
              <Input id="current_password" type="password" autoComplete="current-password" {...form.register("current_password")} />
              {form.formState.errors.current_password && <p className="text-sm text-red-600">{form.formState.errors.current_password.message}</p>}
            </div>
            <div className="space-y-1">
              <label htmlFor="new_password" className="text-sm font-medium">Nouveau mot de passe</label>
              <Input id="new_password" type="password" autoComplete="new-password" {...form.register("new_password")} />
              {form.formState.errors.new_password && <p className="text-sm text-red-600">{form.formState.errors.new_password.message}</p>}
            </div>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <Button type="submit" disabled={form.formState.isSubmitting}>Modifier</Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
