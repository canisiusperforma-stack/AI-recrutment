import type { Role } from "@/types";

export type UserStatus = "ACTIVE" | "SUSPENDED" | "DELETED";

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  status: UserStatus;
  is_email_verified: boolean;
  permissions: string[];
  first_name?: string | null;
  last_name?: string | null;
  avatar_url?: string | null;
  phone_number?: string | null;
  headline?: string | null;
  location?: string | null;
  bio?: string | null;
  linkedin_url?: string | null;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface AuthResponse extends TokenPair {
  user: AuthUser;
}

export interface RegisterInput {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ProfileInput {
  first_name?: string;
  last_name?: string;
  phone?: string;
  location?: string;
  headline?: string;
  summary?: string;
  skills?: string[];
  avatar_url?: string;
  phone_number?: string;
  bio?: string;
  linkedin_url?: string;
}

export interface MessageResponse {
  message: string;
}
