# Guide d'installation — AI Recruitment Platform

## Prérequis

- Node.js 20+ et npm 10+
- Python 3.11+ (3.12 recommandé)
- Docker Engine + Docker Compose v2 (pour l'exécution conteneurisée)

## 1. Configuration de l'environnement

```bash
cp .env.example .env
```

Variables importantes :

| Variable | Rôle | Valeur par défaut |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | URL publique de l'API pour le frontend | `http://localhost:8000` |
| `BACKEND_CORS_ORIGINS` | Origines autorisées (séparées par des virgules) | `http://localhost:3000` |
| `MONGODB_URI` | URI de connexion MongoDB | `mongodb://localhost:27017` |
| `REDIS_URL` | URI Redis | `redis://localhost:6379/0` |
| `JWT_SECRET_KEY` | Signature des tokens | à changer impérativement |
| `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` | Identifiants MinIO | `minioadmin` |
| `S3_BUCKET` | Bucket créé au démarrage | `recruitment` |

En production, remplacez tous les secrets et définissez `ENVIRONMENT=production`, `DEBUG=false`.

## 2. Exécution avec Docker Compose

```bash
docker compose up --build
docker compose ps
```

Services :

| Service | Port | Description |
|---|---|---|
| `frontend` | 3000 | Next.js |
| `backend` | 8000 | FastAPI + OpenAPI |
| `mongo` | 27017 | MongoDB 7 |
| `redis` | 6379 | Redis 7 |
| `minio` | 9000 / 9001 | Stockage objet + console |
| `minio-init` | — | Création du bucket (service one-shot) |
| `coturn` | 3478 / 5349 | TURN, profil `webrtc` |

Volumes persistants : `mongo_data`, `redis_data`, `minio_data`.

Commandes utiles :

```bash
docker compose logs -f backend
docker compose down -v          # supprime aussi les volumes
docker compose --profile webrtc up -d
```

## 3. Exécution locale séparée

```bash
# Backend
cd backend
python -m venv .venv
.venv\Scripts\activate            # Windows
pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8000

# Frontend (autre terminal)
cd frontend
npm install
npm run dev
```

## 4. Vérification

```bash
curl http://localhost:8000/api/v1/health
```

Réponse attendue (avec les dépendances disponibles) :

```json
{
  "status": "ok",
  "service": "AI Recruitment Platform",
  "environment": "development",
  "version": "0.1.0",
  "dependencies": { "mongodb": true, "redis": true }
}
```

Ouvrez ensuite http://localhost:3000 et http://localhost:8000/api/v1/docs.

## 5. Dépannage

- **`docker compose` ne démarre pas** : vérifiez que le daemon Docker est lancé. `docker compose config -q` valide le YAML sans daemon.
- **Health `degraded`** : MongoDB ou Redis n'est pas joignable ; vérifiez `docker compose ps`.
- **Erreur CORS navigateur** : ajoutez l'origine frontend à `BACKEND_CORS_ORIGINS` puis redémarrez le backend.
- **Port déjà utilisé** : ajustez `FRONTEND_PORT`, `BACKEND_PORT`, `MONGO_PORT`, `REDIS_PORT` dans `.env`.
- **`npm ci` échoue** : supprimez `node_modules` et `package-lock.json`, puis `npm install`.
