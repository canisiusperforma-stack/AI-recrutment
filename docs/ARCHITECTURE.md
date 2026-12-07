# Architecture (r?sum?)

## Vue d'ensemble
- **Frontend Next.js** (App Router) : UI candidat/RH/admin, appels REST, Socket.IO client.
- **Backend FastAPI** : API REST `/api/v1`, auth JWT/RBAC, services m?tier, Socket.IO ASGI.
- **MongoDB** : utilisateurs/sessions, offres, candidatures, documents (m?tadonn?es), conversations/messages/appels, notifications, analyses CV.
- **MinIO/S3** : stockage priv? des fichiers (CV, lettres, pi?ces).
- **Redis** : rate limiting/cache (pr?vu pour extension).
- **ChromaDB** : index vectoriel RAG (optionnel; fallback local disponible).

## Flux principaux
1. **Auth** : login -> access JWT + refresh cookie httpOnly rotation; permissions calcul?es c?t? backend.
2. **Candidature** : upload document priv? -> validation MIME/signature/taille -> cr?ation candidature -> notification + analyse IA best-effort.
3. **IA** : extraction texte (PDF/DOCX/OCR/DOC) -> structuration -> matching explicable -> score/justification stock?s.
4. **RAG/Assistant** : indexation chunks (CV/offres) -> recherche filtr?e par r?le/propri?t? -> r?ponse + sources + outils MCP; actions sensibles confirm?es.
5. **Messagerie** : REST historique + Socket.IO temps r?el; WebRTC signal? via Socket.IO.

## S?curit?
- RBAC/permissions backend, isolation donn?es candidat.
- Fichiers priv?s, validation stricte.
- Pas de rejet automatique par IA; pas d'attributs sensibles pour matching.
- Journalisation actions MCP.
