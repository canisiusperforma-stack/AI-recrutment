"use client";

import { apiClient } from "@/services/api-client";
import type {
  ApplyPayload,
  Application,
  ApplicationList,
  ApplicationStats,
  Interview,
  Notification,
} from "../types";

export const applicationsService = {
  apply: (payload: ApplyPayload) => apiClient.post<Application>("/applications/", payload),

  list: (params: { status?: string; job_id?: string; q?: string; page?: number; page_size?: number } = {}) =>
    apiClient.get<ApplicationList>("/applications/", { params }),

  stats: () => apiClient.get<ApplicationStats>("/applications/stats"),

  get: (id: string) => apiClient.get<Application>(`/applications/${id}`),

  changeStatus: (id: string, status: string, note?: string) =>
    apiClient.patch<Application>(`/applications/${id}/status`, { status, note }),

  addComment: (id: string, text: string) =>
    apiClient.post<Application>(`/applications/${id}/comments`, { text }),

  interviews: () => apiClient.get<Interview[]>("/interviews/"),

  scheduleInterview: (payload: {
    application_id: string;
    type: string;
    scheduled_at: string;
    duration_min: number;
    location?: string;
  }) => apiClient.post<Interview>("/interviews/", payload),

  setInterviewStatus: (id: string, status: string) =>
    apiClient.patch<Interview>(`/interviews/${id}`, undefined, {
      params: { status },
    }),

  notifications: () => apiClient.get<Notification[]>("/notifications/"),

  markNotificationRead: (id: string) =>
    apiClient.post<{ read: boolean }>(`/notifications/${id}/read`),
};
