---
name: knex
description: 'Conventions for the data-access layer with Knex 3 + PostgreSQL in this repo — model functions that take knex as the first arg and are grouped into a default-exported object, soft-delete filtering (whereNull deletedAt), insert/update with returning, .modify() query composition, private _-prefixed filter helpers, count-based pagination totals, TypeScript migrations, table typing via knex.d.ts, and model tests against global.db. Use when writing or editing models, migrations, or DB queries.'
---

# Knex Conventions

Models are the **only** place that touches Knex. They live in each feature's `models/` folder (e.g.
[features/users/models/](../../../apps/server/src/features/users/models)). Controllers call models and
pass `knex` explicitly — Knex is never imported into a controller.

## When to Use

- Writing or editing a model function (DB read/write).
- Adding a migration.
- Composing filters, pagination, or soft-delete queries.

## Model Module Shape

Each model function is a plain async function whose **first argument is `knex`**. Functions are grouped
into a single default-exported object. Private helpers are prefixed with `_`.

```ts
import type { Knex } from "knex";
import type { User } from "../types/models";

async function create(
  knex: Knex,
  data: Omit<User, "id" | "createdAt" | "updatedAt" | "deletedAt" | "lastRefreshedAt">,
): Promise<User> {
  const user = await knex("users").insert(data).returning("*");
  return user[0];
}

async function getById(knex: Knex, id: User["id"]): Promise<User | null> {
  const user = await knex("users").where({ id }).whereNull("deletedAt").first();
  return user || null;
}

const UserModel = { create, getById };
export default UserModel;
```

Rules:

- First param is always `knex: Knex`.
- Return domain types from `../types/models`. `get*` functions that may miss return `T | null`
  (`return row || null`).
- `insert(...).returning("*")` / `update(...).returning("*")` return arrays — return `[0]`.
- Never import a global knex instance; never build SQL outside models.

## Soft Deletes

Rows carry a `deletedAt` timestamp (and often `isLive`). Reads exclude soft-deleted rows and "deletes"
update the flag instead of removing rows:

```ts
// read
await knex("users").where({ id }).whereNull("deletedAt").first();

// "delete" (done in controller via updateById)
await UserModel.updateById(knex, id, { isLive: false, deletedAt: new Date() });
```

Always add `.whereNull("deletedAt")` to reads unless the query explicitly targets deleted rows.

## Updates

Set `updatedAt` on every update using `knex.fn.now()`:

```ts
async function updateById(
  knex: Knex,
  id: User["id"],
  data: Partial<Omit<User, "id" | "createdAt" | "updatedAt">>,
): Promise<User> {
  const rows = await knex("users")
    .where({ id })
    .update({ ...data, updatedAt: knex.fn.now() })
    .returning("*");
  return rows[0];
}
```

## Filtering & Pagination

Extract shared filter logic into a private `_`-prefixed helper applied via `.modify()`, so the list
query and the count query stay in sync:

```ts
import type { Static } from "typebox";
import type { GetUsersQuery } from "../schema/user-schema";

async function _modifyPaginationFilters(qb: Knex.QueryBuilder, filters: Static<typeof GetUsersQuery>) {
  if (filters.searchString) {
    qb.where((subQb) => {
      subQb
        .where("u.firstName", "ilike", `%${filters.searchString}%`)
        .orWhere("u.email", "ilike", `%${filters.searchString}%`);
    });
  }
  if (filters.role) qb.where("u.role", filters.role);
  if (typeof filters.isLive === "boolean") qb.where("u.isLive", filters.isLive);
}

async function getPaginatedUsers(knex: Knex, filters: Static<typeof GetUsersQuery>): Promise<User[]> {
  return knex("users as u")
    .select("*")
    .modify((qb) => {
      _modifyPaginationFilters(qb, filters);
      if (filters.sortBy === "firstName") qb.orderBy("u.firstName", filters.sortOrder);
      qb.limit(filters.pageSize).offset((filters.pageNumber - 1) * filters.pageSize);
    });
}

async function getPaginatedUsersTotal(knex: Knex, filters: Static<typeof GetUsersQuery>): Promise<number> {
  const rows = await knex("users as u").count().modify((qb) => _modifyPaginationFilters(qb, filters));
  return Number(rows[0].count);
}
```

Rules:

- Use a table alias (`"users as u"`) and reference columns as `"u.<col>"` in filter helpers.
- Use `ilike` with `%...%` for case-insensitive search; group OR clauses in a nested `.where((subQb) => ...)`.
- Coerce `count()` results with `Number(rows[0].count)`. On PostgreSQL, `count()` returns a `bigint`
  which the `pg` driver yields as a **string**, so the `Number(...)` cast is required (not optional).
- Pagination filter/sort types come from the TypeBox query schema via `Static<typeof GetUsersQuery>`
  (see the [typebox skill](../typebox/SKILL.md)).

## Table Typing

Register every table on Knex's `Tables` interface in
[knex.d.ts](../../../apps/server/src/knex.d.ts) so `knex("users")` is fully typed:

```ts
declare module "knex/types/tables" {
  interface Tables {
    users: User;
    passwordResets: PasswordReset;
  }
}
```

## Migrations

- TypeScript files in [apps/server/migrations/](../../../apps/server/migrations); generate with
  `pnpm knex migrate:make <name>`, apply with `pnpm knex migrate:latest`.
- Export `up` and `down`, both taking `knex: Knex`.
- Standard columns: `uuid("id").primary().defaultTo(knex.fn.uuid())`, `createdAt`/`updatedAt`
  (`defaultTo(knex.fn.now()).notNullable()`), and a nullable `deletedAt` for soft-deletable tables.
- Use camelCase column names (matches the domain types).
- `down` drops tables in reverse dependency order.

```ts
export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable("users", (table) => {
    table.uuid("id").primary().defaultTo(knex.fn.uuid());
    table.timestamp("createdAt").defaultTo(knex.fn.now()).notNullable();
    table.timestamp("updatedAt").defaultTo(knex.fn.now()).notNullable();
    table.timestamp("deletedAt").nullable();
    table.string("email", 100).notNullable().unique();
    table.enum("role", ["admin", "user"]).defaultTo("user").notNullable();
  });
}
```

## Testing Models

- Model tests hit the real test DB via `global.db` (a `Knex` instance) — they do **not** mock Knex.
- Seed each file with `seed("model-name-test")` and generate fake data with `@ngneat/falso`
  (`randEmail`, `randUuid`, `randWord`). Prefer `randUuid()` for unique columns.
- Colocate tests as `*.test.ts` next to the model.

## Checklist

1. First arg is `knex: Knex`; return domain types; `get*` returns `T | null`.
2. Add `.whereNull("deletedAt")` to reads; soft-delete via update.
3. Set `updatedAt: knex.fn.now()` on updates.
4. Share filters via a `_`-prefixed helper and `.modify()`; keep list & count in sync.
5. Group functions into a default-exported object.
6. Register new tables in `knex.d.ts`; add a migration for schema changes.

## References

Official Knex 3 documentation:

- [Query Builder](https://knexjs.org/guide/query-builder.html) — `select`/`insert`/`update`/`del`,
  `returning`, `where`/`whereNull`/`whereIn`, `count`, `limit`/`offset`, `orderBy`.
- [`modify`](https://knexjs.org/guide/query-builder.html#modify) — encapsulating and reusing query
  snippets (the pattern behind the `_`-prefixed filter helpers).
- [`returning`](https://knexjs.org/guide/query-builder.html#returning) — PostgreSQL returns inserted /
  updated rows as an array (hence `[0]`).
- [`count`](https://knexjs.org/guide/query-builder.html#count) — note the `string | number` result type
  and the Postgres `bigint`-as-string behavior.
- [Migrations](https://knexjs.org/guide/migrations.html) — `up`/`down`, the migration CLI, and
  `config.transaction`.
- [Schema Builder](https://knexjs.org/guide/schema-builder.html) — `createTable`, column types,
  constraints, indexes.
- [TypeScript usage](https://knexjs.org/guide/query-builder.html#usage-with-typescript) — typing tables
  via `knex/types/tables` (the `knex.d.ts` registration used here).
- [Transactions](https://knexjs.org/guide/transactions.html) — `knex.transaction` / `transacting`.
