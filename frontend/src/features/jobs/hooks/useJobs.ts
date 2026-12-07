"use client";

import { useQuery } from "@tanstack/react-query";
import { jobs as demoJobs, type DemoJob } from "@/lib/demo-data";
import { jobsService } from "../services/jobs-service";
import { toDemoJob } from "../lib/normalize";
import type { ApiJob, JobFilters } from "../types";

/** Retourne les offres API, avec repli sur les données de démonstration si le backend est absent. */
export function usePublicJobs(filters: JobFilters = {}) {
  return useQuery<DemoJob[]>({
    queryKey: ["jobs", "public", filters],
    queryFn: async () => {
      try {
        const response = await jobsService.search(filters);
        return response.items.length ? response.items.map(toDemoJob) : demoJobs;
      } catch {
        return demoJobs;
      }
    },
  });
}

export function useJobBySlug(slug: string) {
  return useQuery<ApiJob>({
    queryKey: ["jobs", "detail", slug],
    queryFn: () => jobsService.bySlug(slug),
    enabled: Boolean(slug),
  });
}

export function useSavedJobs() {
  return useQuery<ApiJob[]>({
    queryKey: ["jobs", "saved"],
    queryFn: async () => {
      try {
        return (await jobsService.saved()).items;
      } catch {
        return [];
      }
    },
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      try {
        return await jobsService.categories();
      } catch {
        return [];
      }
    },
  });
}
