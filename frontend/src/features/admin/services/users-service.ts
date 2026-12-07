"use client";

import { apiClient } from "@/services/api-client";
import type {
  PermissionCatalog,
  UserCreateInput,
  UserList,
  UserOut,
  UserUpdateInput,
} from "../types";

export const usersService = {
  list: (page = 1, search = "") =>
    apiClient.get<UserList>("/users/", {
      params: { page, page_size: 20, email_contains: search || undefined },
    }),

  get: (id: string) => apiClient.get<UserOut>(`/users/${id}`),

  create: (input: UserCreateInput) => apiClient.post<UserOut>("/users/", input),

  update: (id: string, input: UserUpdateInput) =>
    apiClient.patch<UserOut>(`/users/${id}`, input),

  remove: (id: string) => apiClient.delete<void>(`/users/${id}`),

  catalog: () => apiClient.get<PermissionCatalog>("/users/permissions/catalog"),
};
