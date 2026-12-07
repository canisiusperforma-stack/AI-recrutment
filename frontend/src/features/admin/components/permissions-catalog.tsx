"use client";

import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { usersService } from "../services/users-service";

export function PermissionsCatalog() {
  const query = useQuery({
    queryKey: ["permissions"],
    queryFn: usersService.catalog,
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><h2 className="font-semibold">Matrice des rôles</h2></CardHeader>
        <CardContent>
          {query.isPending && <LoadingState />}
          {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
          {query.data && (
            <div className="space-y-4">
              {Object.entries(query.data.roles).map(([role, permissions]) => (
                <div key={role}>
                  <p className="mb-2 font-medium">{role}</p>
                  <div className="flex flex-wrap gap-2">
                    {permissions.map((permission) => (
                      <Badge key={permission} tone="neutral">{permission}</Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><h2 className="font-semibold">Permissions granulaires</h2></CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {query.data?.all.map((item) => (
              <div key={item.value} className="rounded-md border p-3 text-sm">
                <p className="font-medium">{item.name}</p>
                <p className="font-mono text-xs text-slate-500">{item.value}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
