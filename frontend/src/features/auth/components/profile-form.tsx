"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api-error";
import { ROLE_LABELS } from "@/lib/roles";
import { useSession } from "../hooks/useSession";
import { authService } from "../services/auth-service";
import type { ProfileInput } from "../types";

const schema = z.object({
  first_name: z.string().min(1, "Prénom requis").max(100),
  last_name: z.string().min(1, "Nom requis").max(100),
  phone: z.string().max(30).optional(),
  location: z.string().max(150).optional(),
  headline: z.string().max(200).optional(),
});
type Values = z.infer<typeof schema>;

export function ProfileForm() {
  const { user, hydrate } = useSession();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      first_name: "",
      last_name: "",
      phone: "",
      location: "",
      headline: "",
    },
  });

  useEffect(() => {
    if (user) {
      form.reset({
        first_name: user.first_name ?? "",
        last_name: user.last_name ?? "",
        phone: "",
        location: "",
        headline: "",
      });
    }
  }, [user, form]);

  const onSubmit = async (values: Values) => {
    setError(null);
    setMessage(null);
    try {
      await authService.updateProfile(values as ProfileInput);
      await hydrate();
      setMessage("Profil mis à jour.");
    } catch (exc) {
      setError(errorMessage(exc));
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-semibold">Mon profil</h1>
        <div className="flex gap-2">
          <Badge tone="info">{user ? ROLE_LABELS[user.role] : "—"}</Badge>
          <Badge tone={user?.is_email_verified ? "success" : "warning"}>
            {user?.is_email_verified ? "Email vérifié" : "Email non vérifié"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <p className="mb-4 text-sm text-slate-500">{user?.email}</p>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <div className="space-y-1">
            <label htmlFor="first_name" className="text-sm font-medium">Prénom</label>
            <Input id="first_name" {...form.register("first_name")} />
            {form.formState.errors.first_name && <p className="text-sm text-red-600">{form.formState.errors.first_name.message}</p>}
          </div>
          <div className="space-y-1">
            <label htmlFor="last_name" className="text-sm font-medium">Nom</label>
            <Input id="last_name" {...form.register("last_name")} />
            {form.formState.errors.last_name && <p className="text-sm text-red-600">{form.formState.errors.last_name.message}</p>}
          </div>
          <div className="space-y-1">
            <label htmlFor="phone" className="text-sm font-medium">Téléphone</label>
            <Input id="phone" {...form.register("phone")} />
          </div>
          <div className="space-y-1">
            <label htmlFor="location" className="text-sm font-medium">Localisation</label>
            <Input id="location" {...form.register("location")} />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label htmlFor="headline" className="text-sm font-medium">Titre professionnel</label>
            <Input id="headline" {...form.register("headline")} />
          </div>
          {error && <p role="alert" className="text-sm text-red-600 sm:col-span-2">{error}</p>}
          {message && <p className="text-sm text-green-600 sm:col-span-2">{message}</p>}
          <div className="sm:col-span-2">
            <Button type="submit" disabled={form.formState.isSubmitting}>Enregistrer</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
