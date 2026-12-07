"use client";

import { useQuery } from "@tanstack/react-query";
import { documentsService } from "../services/documents-service";
import type { DocumentOut } from "../types";

export function useDocuments() {
  return useQuery<DocumentOut[]>({
    queryKey: ["documents"],
    queryFn: async () => {
      try {
        return (await documentsService.list()).items;
      } catch {
        return [];
      }
    },
  });
}
