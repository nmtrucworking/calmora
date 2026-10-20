# Calmora · Senova

[![Backend quality gate](https://github.com/nmtrucworking/calmora/actions/workflows/backend.yml/badge.svg)](https://github.com/nmtrucworking/calmora/actions/workflows/backend.yml)

Senova is Calmora's Vietnamese lotus tea experience. This repository contains the public website, product and QR experiences, admin tools, and the FastAPI service behind catalog, inquiries, traceability and content publishing.

[Explore the website](https://senova.nguyenminhtruc.site)

## Stack

| Layer | Technology | Location |
| --- | --- | --- |
| Public site and admin | React 19, TypeScript, Vite, Framer Motion, Three.js | [`apps/frontend`](apps/frontend) |
| API and operations | FastAPI, SQLAlchemy, Alembic | [`apps/backend`](apps/backend) |
| Data | PostgreSQL 16 | [`compose.yaml`](compose.yaml) for local development |
| Public imagery | Cloudflare R2 with a custom public domain | [R2 setup](apps/backend/docs/public-images-r2.md) |

## Run the complete project from the repository root

Prerequisites: Node.js 22+, Python 3.12+, npm and Docker Desktop. Start Docker Desktop first.

```bash
npm run dev
```

The first run creates ignored local `.env` files, installs frontend and backend dependencies, starts PostgreSQL, applies Alembic migrations, imports idempotent seed data, and launches both services. Existing `.env` files are kept as-is.

| Service | Local URL |
| --- | --- |
| Website | http://127.0.0.1:5173 |
| API docs | http://127.0.0.1:8000/docs |
| API health | http://127.0.0.1:8000/api/v1/health |

Press `Ctrl+C` to stop the web processes. PostgreSQL remains available; run `npm run db:down` to stop its container without deleting the database volume.

Other root commands:

```bash
npm run setup       # Reinstall dependencies and create missing local env files
npm run db:up       # Start local PostgreSQL
npm run db:migrate  # Apply migrations and import seeds
npm run check       # Frontend and backend quality gates
npm run db:down     # Stop local PostgreSQL
```

For an existing PostgreSQL service, set `DATABASE_URL` in `apps/backend/.env`; `npm run dev` will use it instead of starting Docker. Set `PYTHON_BIN` before `npm run setup` to choose a Python executable. To enable the admin login locally, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 12 characters) in `apps/backend/.env` before startup; remove bootstrap credentials after creating the admin account in deployed environments.

## Configuration and deployment

- Backend settings: [`apps/backend/.env.example`](apps/backend/.env.example). Frontend settings: [`apps/frontend/.env.example`](apps/frontend/.env.example).
- The API remains the source of truth for published catalog, content, QR and inquiry data. Frontend local fixtures are for development without an API.
- Public images can be uploaded and browsed in admin after [R2 is configured](apps/backend/docs/public-images-r2.md). The local `/assets` files are still a development fallback.
- Frontend deployment: [guide](apps/frontend/docs/deployment.md). Backend deployment: [guide](apps/backend/README.md#deploy-trên-render).

## Documentation

- [Architecture and routes](apps/frontend/docs/architecture.md)
- [Frontend development](apps/frontend/docs/development.md)
- [Backend documentation index](apps/backend/docs/README.md)
- [API contracts](apps/backend/docs/04-api-contracts.md)
- [R2 public images](apps/backend/docs/public-images-r2.md)

## Project status

Senova includes live public and admin flows alongside product assumptions still under validation. Product availability, prices, fulfillment details and traceability claims should be checked against current operational data before publication. See the [current backend implementation](apps/backend/docs/02-current-implementation.md) and [frontend release checklist](apps/frontend/docs/p1-release-checklist.md) for details.
