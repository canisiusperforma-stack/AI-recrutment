"""Permissions granulaires et matrice par rôle.

Les permissions effectives d'un utilisateur sont calculées depuis la base de données,
jamais depuis le token JWT (qui peut être ancien ou falsifié côté client).
"""

from enum import Enum

from .constants import Role


class Permission(str, Enum):
    # Authentification / profil
    PROFILE_READ = "profile:read"
    PROFILE_WRITE = "profile:write"
    PASSWORD_CHANGE = "password:change"

    # Candidat
    CV_READ = "cv:read"
    CV_WRITE = "cv:write"
    APPLICATION_CREATE = "applications:create"
    APPLICATION_READ_OWN = "applications:read:own"
    SAVED_JOBS_WRITE = "saved_jobs:write"

    # Recrutement (RH)
    JOBS_READ = "jobs:read"
    JOBS_WRITE = "jobs:write"
    JOBS_PUBLISH = "jobs:publish"
    CATEGORIES_MANAGE = "categories:manage"
    APPLICATIONS_READ = "applications:read"
    APPLICATIONS_WRITE = "applications:write"
    INTERVIEWS_MANAGE = "interviews:manage"
    EVALUATIONS_WRITE = "evaluations:write"
    MATCHING_RUN = "matching:run"
    AI_ASSISTANT = "ai:assistant"
    REPORTS_READ = "reports:read"

    # Administration
    USERS_READ = "users:read"
    USERS_WRITE = "users:write"
    ROLES_MANAGE = "roles:manage"
    DEPARTMENTS_MANAGE = "departments:manage"
    SETTINGS_MANAGE = "settings:manage"
    LOGS_READ = "logs:read"
    AI_SUPERVISE = "ai:supervise"


ROLE_PERMISSIONS: dict[Role, frozenset[Permission]] = {
    Role.CANDIDATE: frozenset(
        {
            Permission.PROFILE_READ,
            Permission.PROFILE_WRITE,
            Permission.PASSWORD_CHANGE,
            Permission.CV_READ,
            Permission.CV_WRITE,
            Permission.APPLICATION_CREATE,
            Permission.APPLICATION_READ_OWN,
            Permission.SAVED_JOBS_WRITE,
            Permission.AI_ASSISTANT,
        }
    ),
    Role.RH: frozenset(
        {
            Permission.PROFILE_READ,
            Permission.PROFILE_WRITE,
            Permission.PASSWORD_CHANGE,
            Permission.JOBS_READ,
            Permission.JOBS_WRITE,
            Permission.APPLICATIONS_READ,
            Permission.APPLICATIONS_WRITE,
            Permission.INTERVIEWS_MANAGE,
            Permission.EVALUATIONS_WRITE,
            Permission.MATCHING_RUN,
            Permission.AI_ASSISTANT,
            Permission.REPORTS_READ,
        }
    ),
    Role.ADMIN: frozenset(Permission),
}

ALL_PERMISSIONS: list[Permission] = list(Permission)


def effective_permissions(
    role: Role,
    extra: list[Permission] | None = None,
    revoked: list[Permission] | None = None,
) -> set[Permission]:
    """Calcule (rôle + ajouts - retraits). Ne jamais appelé avec un rôle venant du client."""
    perms = set(ROLE_PERMISSIONS.get(role, frozenset()))
    perms.update(extra or [])
    perms.difference_update(revoked or [])
    return perms
