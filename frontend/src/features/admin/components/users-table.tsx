"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { useDebounce } from "@/hooks/useDebounce";
import type { Role } from "@/types";
import type { UserStatus } from "@/features/auth/types";
import { usersService } from "../services/users-service";

const STATUS_TONE = {
  ACTIVE: "success",
  SUSPENDED: "warning",
  DELETED: "danger",
} as const;

export function UsersTable() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search);

  const query = useQuery({
    queryKey: ["users", page, debounced],
    queryFn: () => usersService.list(page, debounced),
  });

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["users"] });
  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: { role?: Role; status?: UserStatus } }) =>
      usersService.update(id, input),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: usersService.remove,
    onSuccess: invalidate,
  });

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Utilisateurs ({query.data?.total ?? 0})</h2>
        <Input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Rechercher par email"
          className="max-w-xs"
          aria-label="Rechercher un utilisateur"
        />
      </CardHeader>
      <CardContent>
        {query.isPending && <LoadingState label="Chargement des utilisateurs..." />}
        {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
        {query.data && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b text-left text-slate-500">
                  <tr>
                    <th className="py-2">Email</th>
                    <th>Rôle</th>
                    <th>Statut</th>
                    <th>Permissions</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.items.map((user) => (
                    <tr key={user.id} className="border-b last:border-0">
                      <td className="py-3">
                        <p className="font-medium">{user.email}</p>
                        <p className="text-xs text-slate-400">
                          {user.extra_permissions.length} ajout(s) · {user.revoked_permissions.length} retrait(s)
                        </p>
                      </td>
                      <td>
                        <select
                          value={user.role}
                          className="rounded-md border bg-transparent px-2 py-1 text-sm"
                          onChange={(event) =>
                            update.mutate({
                              id: user.id,
                              input: { role: event.target.value as Role },
                            })
                          }
                          aria-label={`Rôle de ${user.email}`}
                        >
                          <option value="CANDIDATE">Candidat</option>
                          <option value="RH">RH</option>
                          <option value="ADMIN">Admin</option>
                        </select>
                      </td>
                      <td>
                        <Badge tone={STATUS_TONE[user.status]}>{user.status}</Badge>
                      </td>
                      <td>{user.is_email_verified ? "Vérifié" : "En attente"}</td>
                      <td className="space-x-2 text-right">
                        {user.status === "ACTIVE" ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => update.mutate({ id: user.id, input: { status: "SUSPENDED" } })}
                          >
                            Suspendre
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => update.mutate({ id: user.id, input: { status: "ACTIVE" } })}
                          >
                            Activer
                          </Button>
                        )}
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            if (window.confirm(`Supprimer le compte ${user.email} ?`)) {
                              remove.mutate(user.id);
                            }
                          }}
                        >
                          Supprimer
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex items-center gap-3 text-sm">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Précédent
              </Button>
              <span>Page {page} / {query.data.pages || 1}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= query.data.pages}
                onClick={() => setPage(page + 1)}
              >
                Suivant
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
