---
name: typebox
description: 'Conventions for defining request/response validation and serialization schemas with TypeBox in this repo — Type.Object bodies/params/querystrings, branded UUID params via Type.Unsafe, string transforms (trim/toLowerCase), unions/literals for enums, deriving TypeScript request types with Static, pagination query/response helpers, and custom AJV keywords. Use when adding or editing schema files, request type aliases, or endpoint validation.'
---

# TypeBox Conventions

Schemas define request/response shapes and drive both validation (AJV) and serialization. They live in
each feature's `schema/` folder (e.g.
[features/users/schema/](../../../apps/server/src/features/users/schema)).

> **Import from `typebox`, NOT `@sinclair/typebox`.** This repo uses the `typebox` package:
> `import { Type } from "typebox";` and `import type { Static } from "typebox";`.
>
> `typebox` 1.x is the current line (ESM-only, built for the TypeScript 6/7 compiler). It is the
> successor to the classic `@sinclair/typebox` 0.x package — same author, same `Type.*` builders and
> `Static` inference, but a different npm package name. A TypeBox schema is a plain JSON Schema object
> that AJV validates at runtime and infers as a TypeScript type at compile time.

## When to Use

- Defining a new request body / params / querystring schema.
- Defining a response schema.
- Deriving the TypeScript request type for a controller.
- Adding enums, transforms, branded id params, or pagination.

## Basic Schema

```ts
import { Type } from "typebox";

export const CreateUserBody = Type.Object({
  email: Type.String({ format: "email", transform: ["trim", "toLowerCase"] }),
  password: Type.String({ transform: ["trim"] }),
  firstName: Type.String({ transform: ["trim"] }),
  lastName: Type.String({ transform: ["trim"] }),
  role: Type.Optional(UserRoleSchema),
});
```

Rules:

- Export each schema as a named `const` (PascalCase, suffixed by role: `Body`, `Params`, `Query`,
  `Response`, `Filters`).
- Apply `transform: ["trim"]` (and `"toLowerCase"` for emails) on user-supplied strings. The `transform`
  keyword is enabled via `ajv-keywords` in [server.ts](../../../apps/server/src/server.ts).
- Use `Type.Optional(...)` for optional fields; do not use `Type.Union([..., Type.Null()])` unless a
  literal null is a valid value.

## Enums via Union of Literals

Build enums from the shared `as const` object, not TS `enum`s:

```ts
import { UserRole } from "../types/models";

const UserRoleSchema = Type.Union([Type.Literal(UserRole.ADMIN), Type.Literal(UserRole.USER)]);
```

## Branded UUID Params

Params that carry a branded id use `Type.Unsafe` with a `uuid` format so the static type stays branded:

```ts
import type { UUID } from "@/common/types";

export const GetUserParams = Type.Object({
  id: Type.Unsafe<UUID<"UserId">>({ type: "string", format: "uuid" }),
});
```

## Response Schemas

Response schemas are used for serialization. Keep them flat and explicit:

```ts
export const GetUserResponse = Type.Object({
  id: { type: "string" },
  createdAt: { type: "string" },
  email: { type: "string" },
  firstName: { type: "string" },
  isLive: { type: "boolean" },
  role: { type: "string" },
});
```

For simple acknowledgements, routes may inline `{ success: { type: "boolean" } }` in the route's
`response` map instead of a named schema.

## Deriving Request Types

Controller request types are derived from schemas with `Static` and live in the feature's `types/` folder:

```ts
import type { FastifyRequest } from "fastify";
import type { Static } from "typebox";
import type { CreateUserBody, GetUserParams } from "../schema/user-schema";

export type CreateUserRequest = FastifyRequest<{
  Body: Static<typeof CreateUserBody>;
}>;

export type GetUserRequest = FastifyRequest<{
  Params: Static<typeof GetUserParams>;
}>;
```

- Keys are `Body`, `Params`, `Querystring` (matching Fastify's generics).
- Combine multiple as needed (e.g. `Params` + `Body` for edit endpoints).
- Model filter functions consume schema types directly via `Static<typeof GetUsersQuery>`.

## Pagination

Use [PaginationService](../../../apps/server/src/services/pagination/pagination-service.ts) helpers to
compose paginated query and response schemas:

```ts
import PaginationService from "@/services/pagination/pagination-service";

export const GetUsersFilters = Type.Object({
  searchString: Type.Optional(Type.String({ transform: ["trim"] })),
  role: Type.Optional(UserRoleSchema),
  isLive: Type.Optional(Type.Boolean()),
});

export const GetUsersSortBy = Type.Union([Type.Literal("firstName"), Type.Literal("role")]);

// Adds pageSize/pageNumber/sortBy/sortOrder to the filters.
export const GetUsersQuery = PaginationService.createPaginationQuery(GetUsersFilters, GetUsersSortBy);

// Wraps the item schema in { data, total, pageSize, pageNumber, totalPages }.
export const GetUsersResponse = PaginationService.createPaginationResponse(GetUserResponse);
```

The controller builds the paginated payload with `PaginationService.generatePaginatedResult(...)`.

## Custom AJV Keywords

Custom validation keywords (e.g. `startsWithDialCode`) are registered on AJV in
[server.ts](../../../apps/server/src/server.ts). Reference them in a schema as a normal keyword. Add new
cross-field validators there rather than validating inside controllers.

## Checklist

1. Import `Type` from `typebox`.
2. Name schemas `<Name><Body|Params|Query|Response>` and export as `const`.
3. Add `transform` to user strings; use `Type.Unsafe` for branded UUID params.
4. Build enums from `Type.Union([Type.Literal(...), ...])`.
5. Derive the `FastifyRequest` alias in the feature's `types/` via `Static`.
6. For lists, use the `PaginationService` helpers.

## References

- [`typebox` on npm](https://www.npmjs.com/package/typebox) — the package this repo imports (1.x line).
- [TypeBox documentation](https://sinclairzx81.github.io/typebox/) — full `Type.*` builder reference
  (`Type.Object`, `Type.Union`, `Type.Literal`, `Type.Optional`, `Type.Unsafe`, `Static`, etc.).
- [TypeBox GitHub readme](https://github.com/sinclairzx81/typebox) — overview, `Static` inference, and
  version matrix (1.x vs legacy 0.x `@sinclair/typebox`).
- [`@fastify/type-provider-typebox`](https://github.com/fastify/fastify-type-provider-typebox) — how
  Fastify consumes these schemas for typed validation/serialization.
- [`ajv-keywords`](https://github.com/ajv-validator/ajv-keywords) — provides the `transform` keyword
  (`trim`/`toLowerCase`) enabled in [server.ts](../../../apps/server/src/server.ts).
- [Fastify Validation and Serialization](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/) —
  how `body`/`params`/`querystring`/`response` schemas are applied per route.
