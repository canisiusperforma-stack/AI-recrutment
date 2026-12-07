"use client";

import { useAuthStore } from "@/stores/auth-store";

export function usePermissions() {
  const permissions = useAuthStore((state) => state.user?.permissions ?? []);

  return {
    can: (permission: string) => permissions.includes(permission),
    isAuthenticated: (): boolean => useAuthStore.getState().status === "authenticated",
  };
}
