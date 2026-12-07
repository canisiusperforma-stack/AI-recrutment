import type { Role } from "@/types";

export function homeFor(role: Role | undefined): string {
  switch (role) {
    case "ADMIN":
      return "/admin/dashboard";
    case "RH":
      return "/rh/dashboard";
    case "CANDIDATE":
      return "/candidate/dashboard";
    default:
      return "/login";
  }
}

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administrateur",
  RH: "Recruteur",
  CANDIDATE: "Candidat",
};
