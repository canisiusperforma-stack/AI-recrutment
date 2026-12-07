"""Agrégation des routeurs versionnés."""

from fastapi import APIRouter

from .v1 import (
    admin,
    ai,
    applications,
    auth,
    calls,
    candidates,
    categories,
    conversations,
    dashboard,
    departments,
    documents,
    evaluations,
    health,
    interviews,
    jobs,
    messages,
    notifications,
    users,
)

api_router = APIRouter()

# Seule la route de santé est implémentée lors de l'initialisation.
# Les autres routeurs sont enregistrés vides et seront remplis aux étapes 2 à 10.
for module in (
    auth,
    users,
    jobs,
    candidates,
    applications,
    documents,
    interviews,
    evaluations,
    conversations,
    messages,
    notifications,
    calls,
    ai,
    admin,
    dashboard,
):
    api_router.include_router(module.router)

api_router.include_router(categories.router)
api_router.include_router(departments.router)
api_router.include_router(health.router)
