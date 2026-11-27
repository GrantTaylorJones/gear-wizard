# gear-wizard

Catalogue your gear, tag it by activity, and generate packing lists.
Own a headlamp that shows up in your hiking, bikepacking, climbing, *and* ski-touring
kits? Tag it once, and it appears in each list automatically.

Items can also be generic categories with specific products inside — e.g. a
"Water Purifier" item with variants "Sawyer Squeeze" and "Katadyn BeFree".

## Stack

| Layer | Choice |
|---|---|
| Runtime | Node.js 22 LTS |
| Framework | Next.js 15 (App Router) + React 19 |
| ORM | Prisma 6 |
| Database | PostgreSQL 16 (Docker locally, Azure Flexible Server in prod) |
| Auth | App Service Easy Auth (Entra) in prod; `DEV_USER_ID` locally |
| Lint | ESLint 9 (flat config) |
| Deploy target | Azure App Service (`output: "standalone"`) |

## Prerequisites

- Node.js 22 (there's an `.nvmrc` — `nvm use` / `fnm use` will pick it up)
- Docker Desktop (or another Docker runtime) for local Postgres

## Quickstart

```bash
# 1. Install deps
npm install

# 2. Copy env file (values are dev defaults; safe to commit-less)
cp .env.example .env

# 3. Start local Postgres
docker compose up -d

# 4. Create the database schema
npx prisma migrate dev

# 5. Load sample data (4 activities + 11 items)
npm run db:seed

# 6. Run the app
npm run dev
```

Then open <http://localhost:3000> — you should see the seeded activities list.
Click an activity to see its gear, or go to `/inventory` for the full catalogue.

## Common tasks

| Command | What it does |
|---|---|
| `npm run dev` | Next.js dev server with hot reload |
| `npm run build` | Prisma generate + `next build` (this is what CI runs) |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run db:migrate` | Create + apply a new migration from `schema.prisma` |
| `npm run db:seed` | Re-seed local data (idempotent — wipes and reloads dev-user's rows) |
| `npm run db:studio` | Open Prisma Studio — GUI for browsing/editing the DB |
| `docker compose up -d` / `down` | Start/stop local Postgres |
| `docker compose down -v` | Nuke local Postgres including the volume (start fresh) |

## Project layout

```
app/
  layout.tsx            Root layout (App Router requirement)
  page.tsx              Home page — the activities list (server-rendered)
  inventory/page.tsx    Full gear catalogue with CRUD
  activities/[id]/      Activity detail — gear tagged with that activity
  api/
    activities/route.ts       GET/POST /api/activities
    activities/[id]/route.ts  GET/PATCH/DELETE a single activity
    activities/[id]/gear/     POST — tag existing gear with an activity
    gear/route.ts             GET/POST /api/gear (with ?activities=1,2,3 filter)
    gear/[id]/route.ts        PATCH/DELETE a single gear item
lib/
  prisma.ts             Prisma client singleton (hot-reload safe)
  auth.ts               DEV_USER_ID locally, x-ms-client-principal in prod
prisma/
  schema.prisma         Data model
  seed.ts               Idempotent sample data
  migrations/           Generated SQL migration history (commit these)
docker-compose.yml      Local Postgres (postgres:16-alpine)
prisma.config.ts        Prisma 6 config (schema path + seed command)
eslint.config.mjs       ESLint 9 flat config
```

## How auth works

Every gear/activity query filters on `userId` first — that's the security boundary.

- **Locally**: `lib/auth.ts` returns `process.env.DEV_USER_ID` so the app is
  usable without wiring up an identity provider. Sample data is owned by
  `dev-user`.
- **In production**: Azure App Service Easy Auth injects an
  `x-ms-client-principal` base64-JSON header on every authenticated request.
  `lib/auth.ts` decodes it and uses the stable object-id claim as the user id.
  If the header is missing in prod, requests fail with 401 — intentional.

## Deployment (not wired up yet)

Prod target is Azure App Service (Linux, Node 22) fronted by App Service Easy Auth,
with Azure Database for PostgreSQL Flexible Server. Deployment infrastructure
(Bicep) and a GitHub Actions pipeline are planned in follow-up work; the
`next.config.mjs` already sets `output: "standalone"` so the build artifact is
App-Service-ready.