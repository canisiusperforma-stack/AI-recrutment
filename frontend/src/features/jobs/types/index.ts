export type JobStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "PUBLISHED"
  | "SUSPENDED"
  | "EXPIRED"
  | "ARCHIVED";

export interface ApiJob {
  id: string;
  slug: string;
  title: string;
  company_name: string;
  company_id: string | null;
  department_id: string | null;
  category_id: string | null;
  recruiter_id: string;
  description: string;
  responsibilities: string[];
  required_skills: string[];
  education_level: string | null;
  experience_years: number;
  location: string;
  remote: boolean;
  employment_type: string;
  salary: { min: number | null; max: number | null; currency: string };
  status: JobStatus;
  published_at: string | null;
  closes_at: string | null;
  applications_count: number;
  views_count: number;
  saved: boolean;
  created_at: string;
  updated_at: string;
}

export interface JobListResponse {
  items: ApiJob[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface JobFilters {
  q?: string;
  category_id?: string;
  department_id?: string;
  employment_type?: string;
  location?: string;
  remote?: boolean;
  experience_max?: number;
  sort?: "recent" | "salary";
  page?: number;
  page_size?: number;
  status?: JobStatus;
}

export interface JobCreatePayload {
  title: string;
  company_name?: string;
  description: string;
  responsibilities: string[];
  required_skills: string[];
  education_level?: string;
  experience_years?: number;
  location: string;
  remote?: boolean;
  employment_type?: string;
  salary?: { min?: number; max?: number; currency?: string };
  category_id?: string;
  department_id?: string;
  closes_at?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  active: boolean;
}

export interface Department {
  id: string;
  name: string;
  slug: string;
  company_id: string | null;
  parent_id: string | null;
  head_id: string | null;
  description: string | null;
}
