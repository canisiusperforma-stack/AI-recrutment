# API REST (r?sum?)

Base: `/api/v1` (Swagger: `/api/v1/docs`, OpenAPI: `/api/v1/openapi.json`)

## Auth
- POST `/auth/register`, `/auth/login`, `/auth/logout`, `/auth/refresh`
- POST `/auth/verify-email` `{email, code}`
- POST `/auth/forgot-password`, `/auth/reset-password` `{email, code, new_password}`
- GET/PATCH `/auth/me`, POST `/auth/change-password`

## Users/Admin
- GET `/users` (admin), PATCH `/users/{id}/role|status|permissions`

## Jobs
- GET `/jobs/search` (public), GET `/jobs/{slug}`
- POST `/jobs/` (RH/Admin), PATCH `/jobs/{id}`, submit/publish/suspend/archive
- CRUD cat?gories/d?partements `/categories`, `/departments`
- POST/DELETE `/jobs/{id}/save`, GET `/jobs/saved/me`

## Candidatures & documents
- POST `/documents/upload` (multipart), GET `/documents/`, GET `/documents/{id}/download`, DELETE `/documents/{id}`
- POST `/applications/`, GET `/applications/`, GET `/applications/stats`, GET `/applications/{id}`
- PATCH `/applications/{id}/status`, POST `/applications/{id}/comments`
- POST/GET/PATCH `/interviews/`

## Messagerie & notifications
- REST: `/conversations/*`, `/messages/*`, `/notifications/*`, `/calls/*`
- Socket.IO: voir `docs/MESSAGING_SOCKET_EVENTS.md`

## IA
- POST `/ai/cv/{document_id}/analyze`, GET `/ai/cv/{document_id}`, PUT `/ai/cv/{document_id}/validate`
- POST/GET `/ai/match/{application_id}`
- POST `/ai/assistant/chat` (RAG + outils MCP, confirmation actions sensibles)

## Dashboards
- GET `/dashboard/candidate`, `/dashboard/recruiter`, `/dashboard/admin`
