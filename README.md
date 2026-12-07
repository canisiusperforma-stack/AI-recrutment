# AI Recruitment Platform

Plateforme de recrutement intelligente (Next.js + FastAPI + MongoDB) avec matching IA, RAG, assistant IA, messagerie temps r?el et WebRTC.

## Stack
- **Frontend**: Next.js 16 (App Router), TypeScript, Tailwind CSS v4, shadcn/ui-style, Motion, Recharts
- **Backend**: FastAPI (Python), JWT (access/refresh), RBAC, Socket.IO
- **Data**: MongoDB (Beanie/Motor), Redis (rate limit/cache), MinIO (S3-compatible, stockage priv?)
- **IA**: extraction CV (PyMuPDF/python-docx/Tesseract OCR), matching explicable, RAG (ChromaDB + fallback local), agent/outils MCP
- **Temps r?el**: Socket.IO (messages/pr?sence/notifications), WebRTC (audio/vid?o, signalisation Socket.IO)

## D?marrage rapide (local)
### Pr?requis
- Node.js 20+
- Python 3.12+
- MongoDB local (ou Docker)
- (Optionnel) Redis, MinIO, Tesseract OCR

### 1) Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e .
Copy-Item .env.example .env  # puis ajuster les valeurs
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
API: http://localhost:8000/api/v1/docs  
Health: http://localhost:8000/health

### 2) Frontend
```powershell
cd frontend
npm install
# .env.local : NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
```
App: http://localhost:3000

## Docker (stack)
```powershell
Copy-Item .env.example .env
docker compose up --build
```
Services: mongo, redis, minio, backend, frontend.  
Optionnels (profiles): `chromadb` (`--profile ai`), `coturn` (`--profile webrtc`).

## Variables d'environnement (principales)
Voir `.env.example`. **Ne jamais committer de secrets**.
- `JWT_SECRET_KEY` (changer en prod)
- `MONGODB_URI`, `MONGODB_DB`
- `REDIS_URL`
- `S3_*` / `STORAGE_DRIVER` (`local` ou `s3`)
- `SMTP_*` (email codes de v?rification/reset)
- `BACKEND_CORS_ORIGINS`
- `NEXT_PUBLIC_API_URL`

## Fonctionnalit?s livr?es
- Auth: inscription/connexion/logout/refresh, v?rification email par code 6 chiffres, reset mot de passe par code, RBAC (ADMIN/RH/CANDIDATE), permissions backend.
- Offres: CRUD, workflow (DRAFT/PENDING/PUBLISHED/SUSPENDED/EXPIRED/ARCHIVED), recherche/filtres.
- Candidatures: d?p?t, CV/documents priv?s, workflow statuts, timeline, commentaires RH, entretiens, notifications.
- Documents: validation MIME/signature, taille max, contr?le contenu suspect, stockage priv? MinIO/local.
- IA: extraction CV (PDF/DOCX/OCR image/DOC best-effort), score matching explicable (aucun rejet automatique, pas d'attribut sensible), validation humaine.
- Assistant IA: chat RAG + outils MCP, confirmation obligatoire avant actions sensibles, sources affich?es.
- Messagerie: temps r?el Socket.IO, historique MongoDB, pr?sence, typing, lecture, WebRTC audio/vid?o (signalisation Socket.IO).
- Dashboards: stats r?elles par r?le (candidat/RH/admin) + ?tat services IA.

## Tests
### Backend (pytest) ? ex?cut?s
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -q
```
R?sultat constat? dans cet environnement : **30 passed, 502 warnings**.

### Frontend
```powershell
cd frontend
npm run lint
npm run build
```
R?sultat constat? : lint OK, build OK.

### E2E (Playwright) ? non ex?cut? ici
Des sc?narios smoke sont fournis (`frontend/tests/e2e/smoke.spec.ts`, `playwright.config.ts`).
```powershell
cd frontend
npm i -D @playwright/test
npx playwright install
npx playwright test
```

## S?curit? (?tat)
- Mots de passe hash?s Argon2, JWT access court + refresh rotation/r?vocation.
- RBAC/permissions appliqu?s c?t? backend.
- Documents priv?s (pas d'acc?s public), contr?le d'acc?s propri?taire/RH autoris?.
- Validation upload (type MIME, signature, taille, patterns suspects).
- CORS configur? par env; rate limiting pr?sent sur endpoints auth.
- Actions MCP sensibles avec confirmation.
- RAG filtr? par r?le/propri?t? (pas de fuite inter-candidat).

## Documentation compl?mentaire
- `docs/REALISATION_PROJET.md`
- `docs/MESSAGING_SOCKET_EVENTS.md`
- `docs/API_REST.md`
- `docs/ARCHITECTURE.md`

## Limites connues / ? finaliser
- Ex?cution Playwright non r?alis?e dans cet environnement (navigateurs non install?s).
- Installation compl?te `chromadb/langchain/mcp` peut n?cessiter installation manuelle selon l'environnement.
- OCR image n?cessite Tesseract install? sur la machine.
- WebRTC en r?seau strict n?cessite TURN configur? (coturn fourni en profile).
- Quelques listes dashboard utilisent un fallback d?mo si endpoint d?taill? absent; les KPI principaux sont r?els.
