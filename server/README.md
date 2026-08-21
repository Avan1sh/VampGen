# VAMPGEN API

REST backend for VAMPGEN — **Express · TypeScript · Prisma**.
Local dev runs on **SQLite** (zero-setup); production deploys to **PostgreSQL**.

## Quick start

```bash
# 1. Install deps
npm install

# 2. Create the local database + generate the Prisma client
npm run prisma:migrate

# 3. Seed the catalog (from the front-end product data)
npm run seed

# 4. Start the API (http://localhost:4000)
npm run dev
```

No database server to install — Prisma creates `prisma/dev.db` (SQLite) for you.

<details>
<summary><b>Prefer PostgreSQL locally?</b></summary>

A `docker-compose.yml` is included. Set `datasource db { provider = "postgresql" }` in
`prisma/schema.prisma`, point `DATABASE_URL` at the container, then:

```bash
npm run db:up          # start Postgres in Docker
npm run prisma:migrate
npm run seed
```
</details>

## Scripts
| Command | Description |
|---|---|
| `npm run dev` | Start the API with hot reload (tsx) |
| `npm run prisma:migrate` | Create & apply a migration (also creates the DB) |
| `npm run seed` | Seed the database from the front-end catalog |
| `npm run prisma:studio` | Open Prisma Studio (DB GUI) |
| `npm run db:up` / `db:down` | Start / stop the optional Postgres container |
| `npm run typecheck` | Type-check without emitting |

See [`../docs/BACKEND.md`](../docs/BACKEND.md) for architecture, schema, and API design.
