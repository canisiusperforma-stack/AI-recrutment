"use client";

import { apiClient } from "@/services/api-client";
import { API_BASE_URL } from "@/lib/env";
import type { DocumentOut, DocumentList } from "../types";

export const documentsService = {
  list: () => apiClient.get<DocumentList>("/documents/"),

  upload: (file: File, type: "CV" | "COVER_LETTER" | "OTHER", isPrimary = false) => {
    const form = new FormData();
    form.append("file", file);
    form.append("document_type", type);
    form.append("is_primary", String(isPrimary));
    return apiClient.post<DocumentOut>("/documents/upload", form);
  },

  downloadUrl: (id: string) => `${API_BASE_URL}/documents/${id}/download`,

  remove: (id: string) => apiClient.delete<void>(`/documents/${id}`),
};
