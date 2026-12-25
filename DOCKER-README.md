# Run AI Real-Time Chat with Docker

These Docker files are optional. They do not replace or modify the existing local Python virtual environment, Node installation, or local PostgreSQL database.

## Included files

- `backend/Dockerfile` — FastAPI image; runs Alembic migrations before Uvicorn.
- `frontend/Dockerfile` — multi-stage Next.js production image.
- `docker-compose.yml` — frontend, backend, and a separate PostgreSQL container.
- `.dockerignore` — excludes secrets, dependencies, caches, and local uploads from the Docker build context.

## Prerequisites

Install and start Docker Desktop. From the project root, make sure `backend/.env` exists and contains the backend variables already used by the application:

- `JWT_SECRET_KEY`
- `JWT_ALGORITHM`
- `ACCESS_TOKEN_EXPIRE_MINUTES`
- `GROQ_API_KEY`
- `GROQ_MODEL`

The Compose file reads `backend/.env` into the backend container, then overrides only the database connection variables to point to the Compose PostgreSQL service. It does not edit `backend/.env`.

The Docker database is a separate database with its own named volume. It does not connect to or modify your local PostgreSQL instance.

## Build and start

Run from the repository root:

```powershell
docker compose up --build
```

Open:

- Frontend: http://localhost:3000
- Backend health: http://localhost:8000/health
- API documentation: http://localhost:8000/docs

Stop containers:

```powershell
docker compose down
```

Stop containers and delete the Docker PostgreSQL data volume:

```powershell
docker compose down -v
```

**Warning:** `docker compose down -v` permanently deletes the database data stored in the Compose volume. Do not run it if you need to keep Docker database data.

## Important configuration notes

1. The frontend's `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_WS_URL` are build-time values. The supplied Compose setup builds the browser bundle with `http://localhost:8000` and `ws://localhost:8000`, which are correct when the browser is on the same computer as Docker.
2. The backend container runs `alembic upgrade head` before starting FastAPI. This targets only the Compose PostgreSQL database configured in `docker-compose.yml`.
3. Uploaded avatars are stored in the `backend_uploads` named volume so they survive container recreation. This is separate from your existing `backend/uploads` folder.
4. The current backend CORS configuration allows `http://localhost:3000`, which matches this local Compose setup. Add your deployed frontend origin separately when configuring production.
5. The Compose PostgreSQL credentials are for local development only. Do not reuse them for a public production database.
6. Ensure `groq==1.7.0` is present in `backend/requirements.txt` before building the backend image.
7. If your frontend uses additional files at runtime beyond `app`, `public`, `.next`, `node_modules`, `package.json`, and `next.config.ts`, add the required files to the runner stage.

## Troubleshooting

View service logs:

```powershell
docker compose logs -f backend
docker compose logs -f frontend
docker compose logs -f db
```

Rebuild after dependency or source changes:

```powershell
docker compose down
docker compose up --build
```
