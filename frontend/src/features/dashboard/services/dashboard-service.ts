"use client";

import { apiClient } from "@/services/api-client";

export const dashboardService = {
  candidate: () => apiClient.get<Record<string, unknown>>("/dashboard/candidate"),
  recruiter: () => apiClient.get<Record<string, unknown>>("/dashboard/recruiter"),
  admin: () => apiClient.get<Record<string, unknown>>("/dashboard/admin"),
};
