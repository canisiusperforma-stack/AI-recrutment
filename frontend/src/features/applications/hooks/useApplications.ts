"use client";

import { useQuery } from "@tanstack/react-query";
import { applications as demoApplications } from "@/lib/demo-data";
import { applicationsService } from "../services/applications-service";
import type { Application, ApplicationStats } from "../types";

const demoAsApi: Application[] = demoApplications.map((item) => ({
  id: item.id,
  job_id: item.id,
  job_title: item.job,
  company_name: item.company,
  candidate_id: "demo",
  candidate_name: "Vous",
  candidate_email: "",
  recruiter_id: null,
  status: item.stage === "PRÉSÉLECTION" ? "SHORTLISTED" : item.stage === "ENTRETIEN" ? "INTERVIEW" : item.stage === "ÉVALUATION" ? "UNDER_REVIEW" : item.stage === "OFFRE" ? "ACCEPTED" : "SUBMITTED",
  cv_document_id: "demo-cv",
  cover_letter_document_id: null,
  cover_letter_text: null,
  additional_document_ids: [],
  ai_score: item.score,
  timeline: [{ at: item.date, status: "SUBMITTED", actor_id: "demo", note: "Candidature envoyée" }],
  comments: [],
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
}));

export function useApplications(params: Record<string, string | number | undefined> = {}) {
  return useQuery<Application[]>({
    queryKey: ["applications", params],
    queryFn: async () => {
      try {
        return (await applicationsService.list(params)).items;
      } catch {
        return demoAsApi;
      }
    },
  });
}

export function useApplicationStats() {
  return useQuery<ApplicationStats>({
    queryKey: ["applications", "stats"],
    queryFn: async () => {
      try {
        return await applicationsService.stats();
      } catch {
        return {
          total: demoAsApi.length,
          by_status: {
            SUBMITTED: 1,
            UNDER_REVIEW: 1,
            SHORTLISTED: 1,
            INTERVIEW: 1,
            ACCEPTED: 1,
            REJECTED: 0,
          },
        };
      }
    },
  });
}
