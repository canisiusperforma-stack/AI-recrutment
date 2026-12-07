import type { Role } from "@/types";
import type { UserStatus } from "@/features/auth/types";

export interface UserOut {
  id: string;
  email: string;
  role: Role;
  status: UserStatus;
  is_email_verified: boolean;
  token_version: number;
  extra_permissions: string[];
  revoked_permissions: string[];
  created_at: string;
  last_login_at: string | null;
}

export interface UserList {
  items: UserOut[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface UserCreateInput {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: Extract<Role, "RH" | "ADMIN">;
  company_id?: string;
  department_id?: string;
}

export interface UserUpdateInput {
  role?: Role;
  status?: UserStatus;
  extra_permissions?: string[];
  revoked_permissions?: string[];
}

export interface PermissionCatalog {
  roles: Record<string, string[]>;
  all: { value: string; name: string }[];
}
