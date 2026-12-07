// Client des endpoints d'authentification (cookies httpOnly gérés par le backend).

"use client";

import { apiClient, setRefreshHandler } from "@/services/api-client";
import type {
  AuthResponse,
  AuthUser,
  LoginInput,
  MessageResponse,
  ProfileInput,
  RegisterInput,
  TokenPair,
} from "../types";

export const authService = {
  register: (input: RegisterInput) =>
    apiClient.post<AuthResponse>("/auth/register", input),

  login: (input: LoginInput) => apiClient.post<AuthResponse>("/auth/login", input),

  logout: () => apiClient.post<MessageResponse>("/auth/logout"),

  refresh: () =>
    apiClient.post<TokenPair>(
      "/auth/refresh",
      undefined,
      { retryOnUnauthorized: false },
    ),

  me: () => apiClient.get<AuthUser>("/auth/me"),

  updateProfile: (input: ProfileInput) =>
    apiClient.patch<AuthUser>("/auth/me", input),

  uploadAvatar: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient.post<AuthUser>("/auth/me/avatar", form);
  },

  changePassword: (current_password: string, new_password: string) =>
    apiClient.post<MessageResponse>("/auth/change-password", {
      current_password,
      new_password,
    }),

  verifyEmail: (email: string, code: string) =>
    apiClient.post<MessageResponse>("/auth/verify-email", { email, code }),

  resendVerification: () =>
    apiClient.post<MessageResponse>("/auth/resend-verification"),

  forgotPassword: (email: string) =>
    apiClient.post<MessageResponse>("/auth/forgot-password", { email }),

  resetPassword: (email: string, code: string, new_password: string) =>
    apiClient.post<MessageResponse>("/auth/reset-password", {
      email,
      code,
      new_password,
    }),
};

// Le client API tente automatiquement un refresh sur 401 (une seule fois).
setRefreshHandler(async () => {
  try {
    await authService.refresh();
    return true;
  } catch {
    return false;
  }
});
