export type ApplicationStatus =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "SHORTLISTED"
  | "INTERVIEW"
  | "ACCEPTED"
  | "REJECTED";

export interface TimelineEvent {
  at: string;
  status: ApplicationStatus;
  actor_id: string;
  note: string | null;
}

export interface InternalComment {
  author_id: string;
  text: string;
  at: string;
}

export interface Application {
  id: string;
  job_id: string;
  job_title: string;
  company_name: string;
  candidate_id: string;
  candidate_name: string;
  candidate_email: string;
  recruiter_id: string | null;
  status: ApplicationStatus;
  cv_document_id: string;
  cover_letter_document_id: string | null;
  cover_letter_text: string | null;
  additional_document_ids: string[];
  ai_score: number | null;
  ai_status?: string;
  ai_explanation?: Record<string, unknown>;
  timeline: TimelineEvent[];
  comments: InternalComment[];
  created_at: string;
  updated_at: string;
}

export interface ApplicationList {
  items: Application[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface ApplicationStats {
  total: number;
  by_status: Record<ApplicationStatus, number>;
  average_score?: number | null;
}

export interface ApplyPayload {
  job_id: string;
  cv_document_id: string;
  cover_letter_document_id?: string | null;
  cover_letter_text?: string | null;
  additional_document_ids?: string[];
}

export interface Interview {
  id: string;
  application_id: string;
  job_id: string;
  candidate_id: string;
  recruiter_id: string;
  type: string;
  scheduled_at: string;
  duration_min: number;
  location: string | null;
  status: string;
  notes: string | null;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}
