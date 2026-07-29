# Copilot Instructions

Fastify + PostgreSQL monorepo boilerplate (pnpm workspaces). The main app is
[apps/server](apps/server) — a TypeScript Fastify API using TypeBox schemas, Knex query builder,
and JWT auth. A background [apps/worker](apps/worker) also exists.

## Tech Stack

- **Runtime**: Node.js (ESM, `"type": "module"`), TypeScript, `tsx` for dev/build.
- **Web**: Fastify 5 with `@fastify/type-provider-typebox`, autoloaded plugins & routes.
- **Validation/Serialization**: TypeBox (`typebox` package — import `Type`/`Static`, NOT `@sinclair/typebox`).
- **DB**: PostgreSQL via Knex 3. Migrations & seeds are TypeScript.
- **Auth**: `@fastify/jwt` + cookie plugin, permission-based `preHandler` guards.
- **Testing**: Vitest. Fake data via `@ngneat/falso` (seeded per file).
- **Tooling**: Biome for lint/format (2-space indent, 120 line width, organize imports on).

## Common Commands

Run from [apps/server](apps/server):

- `pnpm dev` — start dev server (`tsx watch`).
- `pnpm test:unit` — run Vitest once.
- `pnpm ci` — typecheck (`tsc --noEmit`).
- `pnpm knex migrate:make <name>` / `migrate:latest` — migrations.

## Feature Architecture

Features live under [apps/server/src/features/](apps/server/src/features). Each feature groups its
`controllers/`, `models/`, `schema/`, `types/`, and `errors/`. Routes are separate, under
[apps/server/src/routes/](apps/server/src/routes) and are autoloaded with a versioned URL prefix
(`v1/...`) driven by folder names.

The request flow is: **route → schema (TypeBox) → controller → model (Knex) → DB**.

### Feature Domain Boundaries

Features are self-contained domains. A feature's controllers and models must only import from **their
own** feature — no cross-feature imports between domains. The **only** exception is `users`, which other
features may depend on (auth/identity is foundational).

When two features genuinely need to share logic or a feature needs to reach beyond its own domain, that
cross-feature need is expressed through a **service** under
[apps/server/src/services/](apps/server/src/services) (e.g. `email/`, `pagination/`). Services are
feature-agnostic, reusable modules (default-exported object of functions, same shape as controllers/models)
that any feature may import. Controllers orchestrate services; features never reach into each other directly.

- **Routes** register HTTP methods, attach TypeBox `schema`, and wire `preHandler` guards
  (`server.authenticate`, `server.requirePermission(...)`). See the [fastify skill](.github/skills/fastify/SKILL.md).
- **Schemas** define request/response shapes with TypeBox. See the [typebox skill](.github/skills/typebox/SKILL.md).
- **Controllers** are plain async functions `(request, reply) => ...` grouped into a default-exported
  object. They orchestrate models/services and throw typed `ApiError`s. They never build SQL.
- **Models** are the only place that touches Knex. Plain async functions taking `knex` as the first
  arg, grouped into a default-exported object. See the [knex skill](.github/skills/knex/SKILL.md).
- **Types** derive request types from schemas via `FastifyRequest<{ Body/Params/Querystring: Static<typeof X> }>`.
- **Errors** subclass `ApiError` (see [common/api-error.ts](apps/server/src/common/api-error.ts)) with a
  status code + message; the global error handler in [server.ts](apps/server/src/server.ts) serializes them.

## Key Conventions

- **Module export shape**: controllers and models export a single default object whose keys are the
  functions (e.g. `const UserController = { createUser, ... }; export default UserController;`).
  Private helpers are prefixed with `_` (e.g. `_modifyPaginationFilters`).
- **`knex` is passed explicitly** as the first argument to every model function — never imported globally.
  In controllers it comes from `request.server.knex`.
- **Soft deletes**: rows use `deletedAt`; queries filter with `.whereNull("deletedAt")` and "deletes"
  set `deletedAt`/`isLive: false` rather than removing rows.
- **Branded IDs**: use `UUID<"UserId">` (see [common/types.ts](apps/server/src/common/types.ts)) for id types.
- **Path alias**: `@/` maps to `apps/server/src/`.
- **Errors over ad-hoc responses**: throw an `ApiError` subclass instead of returning error replies.
- **Permissions**: guard admin routes with `server.requirePermission(permissions.X)` from
  [common/permissions.ts](apps/server/src/common/permissions.ts).

## Testing Conventions

- Use `@ngneat/falso` for all fake data (`randEmail`, `randUuid`, `randWord`, ...). Never
  `crypto.randomUUID()`, `Math.random()`, or ad-hoc generators.
- Seed each test file with `seed("descriptive-name")` for determinism.
- For unique columns, prefer `randUuid()` over `randWord()` to avoid duplicate-key collisions.
- Controller tests mock the model & external libs (`vi.mock(...)`); model tests hit the real test DB
  via `global.db`.
- Test files are colocated next to source as `*.test.ts`.
