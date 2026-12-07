"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LoadingState } from "@/components/ui/loading-state";
import { homeFor } from "@/lib/roles";
import type { Role } from "@/types";
import { useSession } from "../hooks/useSession";

/** Redirection selon le rôle ; le backend reste l'autorité pour les permissions. */
export function RoleGuard({ allowed, children }: { allowed: Role[]; children: ReactNode }) {
  const { user, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }
    if (status === "authenticated" && (!user || !allowed.includes(user.role))) {
      router.replace(homeFor(user?.role));
    }
  }, [status, user, allowed, router]);

  if (status !== "authenticated" || !user || !allowed.includes(user.role)) {
    return <LoadingState label="Vérification de la session..." />;
  }

  return children;
}
