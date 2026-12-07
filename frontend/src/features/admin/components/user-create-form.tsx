"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api-error";
import { usersService } from "../services/users-service";

const schema = z.object({
  email: z.string().min(1).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Email invalide"),
  password: z
    .string()
    .min(8, "8 caractères minimum")
    .regex(/[a-z]/).regex(/[A-Z]/).regex(/\d/, "Un chiffre est requis"),
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  role: z.enum(["RH", "ADMIN"]),
});
type Values = z.infer<typeof schema>;

export function UserCreateForm() {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      password: "",
      first_name: "",
      last_name: "",
      role: "RH",
    },
  });

  const mutation = useMutation({
    mutationFn: usersService.create,
    onSuccess: (user) => {
      setMessage(`Compte ${user.email} créé.`);
      setError(null);
      form.reset();
      void queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (exc) => setError(errorMessage(exc)),
  });

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <h2 className="font-semibold">Créer un compte RH / Admin</h2>
        <Badge tone="info">Admin</Badge>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={form.handleSubmit((v) => mutation.mutate(v))} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="new-first" className="text-sm font-medium">Prénom</label>
              <Input id="new-first" {...form.register("first_name")} />
            </div>
            <div className="space-y-1">
              <label htmlFor="new-last" className="text-sm font-medium">Nom</label>
              <Input id="new-last" {...form.register("last_name")} />
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="new-email" className="text-sm font-medium">Email</label>
            <Input id="new-email" type="email" {...form.register("email")} />
            {form.formState.errors.email && <p className="text-sm text-red-600">{form.formState.errors.email.message}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="new-password" className="text-sm font-medium">Mot de passe</label>
              <Input id="new-password" type="password" {...form.register("password")} />
              {form.formState.errors.password && <p className="text-sm text-red-600">{form.formState.errors.password.message}</p>}
            </div>
            <div className="space-y-1">
              <label htmlFor="new-role" className="text-sm font-medium">Rôle</label>
              <select id="new-role" className="h-10 w-full rounded-md border px-2 text-sm" {...form.register("role")}>
                <option value="RH">RH</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>
          </div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          {message && <p className="text-sm text-green-600">{message}</p>}
          <Button type="submit" disabled={mutation.isPending}>Créer le compte</Button>
        </form>
      </CardContent>
    </Card>
  );
}
