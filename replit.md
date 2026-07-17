# Task Tracker

A PWA task tracking web app with project organization, priority management, and a dark "cockpit" aesthetic. Built as a full-stack pnpm monorepo with Docker support.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/task-tracker run dev` — run the frontend (PWA, port 26123)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Docker

Run the full stack (frontend + API + PostgreSQL) with Docker Compose:

```bash
docker compose up --build
```

Open http://localhost:3000 in your browser.

**Files:**
- `Dockerfile.api` — multi-stage build for the Express API server
- `Dockerfile.web` — multi-stage Vite build + nginx static server
- `docker-compose.yml` — orchestrates db, migrate, api, web services
- `docker/nginx.conf` — nginx config with `/api/` proxy and SPA fallback
- `.dockerignore` — excludes node_modules, dist, dev artifacts

The `migrate` service runs `drizzle-kit push` on first startup before the API starts.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Frontend: React + Vite + Tailwind CSS + shadcn/ui
- PWA: vite-plugin-pwa (service worker, installable, offline cache)
- Routing: wouter
- API client: TanStack React Query + Orval-generated hooks
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle for API), Vite (frontend)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all contracts)
- `lib/db/src/schema/` — Drizzle ORM table definitions (projects.ts, tasks.ts)
- `artifacts/api-server/src/routes/` — Express route handlers (health, projects, tasks)
- `artifacts/task-tracker/src/` — React PWA frontend
  - `src/pages/` — dashboard, all-tasks, projects-list, project-detail
  - `src/components/` — task-card, task-edit-sheet, task-quick-add, layout, install-prompt
  - `src/index.css` — dark cockpit theme (amber primary on near-black)

## Architecture decisions

- OpenAPI-first: all contracts defined in `lib/api-spec/openapi.yaml`; never write hooks or Zod schemas by hand
- Shared API server: both the Replit preview and Docker use the same Express app; the frontend proxies `/api/*` via nginx in Docker, via Replit's path router in dev
- PWA manifest and service worker configured via vite-plugin-pwa; service worker caches static assets and API GET responses for offline resilience
- Docker compose runs a one-off `migrate` service (drizzle-kit push) before starting the API to keep schema in sync without a migration file system

## Product

Task Tracker is a personal productivity app for managing tasks organized into projects. Features:
- Dashboard with summary stats (total/todo/in-progress/done/overdue/urgent/due-today)
- All-tasks view with filters by status, priority, project
- Projects view with task counts per project
- Project detail view (tasks scoped to one project)
- Inline quick-add (press Enter), task edit sheet (click task)
- Toggle complete on cards, priority badges (urgent/high/medium/low), overdue highlighting
- PWA: installable, works offline, service worker caching

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After any OpenAPI spec change, always run `pnpm --filter @workspace/api-spec run codegen` before touching frontend or backend code — stale generated types cause confusing errors
- `drizzle-kit push` works for dev; in Docker the `migrate` service handles it at startup
- The `dueDate` field is a `date` (not `timestamp`) in Postgres; Orval/Zod may coerce it to a JS Date — always convert to `string` with `.toISOString().split('T')[0]` before inserting into Drizzle

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
