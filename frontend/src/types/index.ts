/** Types globaux partagés entre les features. */

export type Role = "CANDIDATE" | "RH" | "ADMIN";

export interface User {
  id: string;
  email: string;
  role: Role;
  status: "ACTIVE" | "SUSPENDED" | "DELETED";
  company_id?: string | null;
  permissions?: string[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface HealthResponse {
  status: "ok" | "degraded";
  service: string;
  environment: string;
  version: string;
  timestamp: string;
  dependencies: { mongodb: boolean; redis: boolean };
}
