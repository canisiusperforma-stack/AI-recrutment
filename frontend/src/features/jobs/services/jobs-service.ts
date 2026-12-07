"use client";

import { apiClient } from "@/services/api-client";
import type {
  Category,
  Department,
  JobCreatePayload,
  JobFilters,
  JobListResponse,
  ApiJob,
} from "../types";

export const jobsService = {
  search: (filters: JobFilters = {}) =>
    apiClient.get<JobListResponse>("/jobs/", { params: { ...filters } }),

  mine: (page = 1, page_size = 50) =>
    apiClient.get<JobListResponse>("/jobs/mine", { params: { page, page_size } }),

  saved: () => apiClient.get<JobListResponse>("/jobs/saved"),

  bySlug: (slug: string) => apiClient.get<ApiJob>(`/jobs/slug/${encodeURIComponent(slug)}`),

  create: (payload: JobCreatePayload) => apiClient.post<ApiJob>("/jobs/", payload),

  update: (id: string, payload: Partial<JobCreatePayload>) =>
    apiClient.patch<ApiJob>(`/jobs/${id}`, payload),

  submit: (id: string) => apiClient.post<ApiJob>(`/jobs/${id}/submit`),

  publish: (id: string) => apiClient.post<ApiJob>(`/jobs/${id}/publish`),

  suspend: (id: string) => apiClient.post<ApiJob>(`/jobs/${id}/suspend`),

  archive: (id: string) => apiClient.post<ApiJob>(`/jobs/${id}/archive`),

  save: (id: string) => apiClient.post<{ saved: boolean }>(`/jobs/${id}/save`),

  unsave: (id: string) => apiClient.delete<{ saved: boolean }>(`/jobs/${id}/save`),

  categories: () => apiClient.get<Category[]>("/categories/"),

  departments: () => apiClient.get<Department[]>("/departments/"),

  createCategory: (name: string, description?: string) =>
    apiClient.post<Category>("/categories/", { name, description }),

  createDepartment: (payload: { name: string; company_id?: string; parent_id?: string }) =>
    apiClient.post<Department>("/departments/", payload),
};
