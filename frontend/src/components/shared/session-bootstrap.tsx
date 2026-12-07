"use client";

import { useSession } from "@/features/auth/hooks/useSession";

/** Hydrate la session utilisateur au montage de l'application. */
export function SessionBootstrap({ children }: { children: React.ReactNode }) {
  useSession();
  return children;
}
