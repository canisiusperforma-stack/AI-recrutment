"use client";

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { homeFor } from "@/lib/roles";
import { authService } from "../services/auth-service";
import type { LoginInput, RegisterInput } from "../types";

export function useSession() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  const setUser = useAuthStore((state) => state.setUser);
  const setStatus = useAuthStore((state) => state.setStatus);
  const clear = useAuthStore((state) => state.clear);

  const hydrate = useCallback(async () => {
    setStatus("loading");
    try {
      setUser(await authService.me());
    } catch {
      clear();
    }
  }, [setStatus, setUser, clear]);

  useEffect(() => {
    if (status === "idle") void hydrate();
  }, [status, hydrate]);

  const login = useCallback(
    async (input: LoginInput) => {
      const response = await authService.login(input);
      setUser(response.user);
      return response.user;
    },
    [setUser],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const response = await authService.register(input);
      setUser(response.user);
      return response.user;
    },
    [setUser],
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      clear();
      router.replace("/");
      router.refresh();
    }
  }, [clear, router]);

  const can = useCallback(
    (permission: string) => user?.permissions.includes(permission) ?? false,
    [user],
  );

  return {
    user,
    status,
    login,
    register,
    logout,
    hydrate,
    can,
    redirectPath: homeFor(user?.role),
  };
}
