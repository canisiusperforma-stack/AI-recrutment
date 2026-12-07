"use client";

import { apiClient } from "@/services/api-client";

export interface MatchExplanation {
  score: number;
  recommendation: string;
  matched_skills: string[];
  missing_skills: string[];
  matched_experience: string[];
  matched_education: string[];
  matched_certifications: string[];
  strengths: string[];
  gaps: string[];
  summary: string;
}

export interface MatchResult {
  application_id: string;
  status: string;
  score: number | null;
  explanation: MatchExplanation | null;
}

export interface CVAnalysis {
  id: string;
  document_id: string;
  status: string;
  extracted: {
    first_name?: string | null;
    last_name?: string | null;
    email?: string | null;
    phone?: string | null;
    skills: string[];
    education: string[];
    degrees: string[];
    experiences: string[];
    languages: string[];
    certifications: string[];
  };
  error?: string | null;
}

export const aiService = {
  analyzeCv: (documentId: string) => apiClient.post<CVAnalysis>(`/ai/cv/${documentId}/analyze`),
  getCvAnalysis: (documentId: string) => apiClient.get<CVAnalysis>(`/ai/cv/${documentId}`),
  matchApplication: (applicationId: string) => apiClient.post<MatchResult>(`/ai/match/${applicationId}`),
  getMatch: (applicationId: string) => apiClient.get<MatchResult>(`/ai/match/${applicationId}`),
};
