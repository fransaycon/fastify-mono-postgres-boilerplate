---
name: fastify
description: 'Conventions for building Fastify HTTP layers in this repo — routes, controllers, plugins, preHandler guards (authenticate / requirePermission), the FastifyTypebox instance, autoloading, and the ApiError-based error handler. Use when adding or editing routes, controllers, plugins, auth guards, or wiring a new feature endpoint.'
---

# Fastify Conventions

Request flow: **route → schema (TypeBox) → controller → model (Knex) → DB**.
Routes live in [src/routes/](../../../apps/server/src/routes) (versioned, e.g. `v1/...`); controllers,
schemas, types, and errors live per-feature under [src/features/](../../../apps/server/src/features).

## When to Use

- Adding a new endpoint (route + controller).
- Wiring auth / permission guards.
- Writing or editing a Fastify plugin.
- Understanding how routes and plugins are autoloaded.

## Autoloading & URL Prefixes

- Plugins in [src/plugins/](../../../apps/server/src/plugins) and routes in
  [src/routes/](../../../apps/server/src/routes) are registered via `@fastify/autoload` in
  [server.ts](../../../apps/server/src/server.ts).
- Routes use `dirNameRoutePrefix: true`, so folder names become URL segments. A file at
  `routes/v1/admin/users/user-routes.ts` is mounted under `/v1/admin/users`.
- Wrap Knex/Redis/etc. plugins with `fastify-plugin` (`fp(...)`) so decorators are visible app-wide.

## Route Module Shape

Every route file default-exports a plugin function with this exact signature and calls `next()`:

```ts
import type { FastifyPluginCallback, FastifyPluginOptions } from "fastify";
import permissions from "@/common/permissions";
import type { FastifyTypebox } from "@/common/types";
import UserController from "@/features/users/controllers/user-controller";
import { CreateUserBody } from "@/features/users/schema/user-schema";

export default function adminUserRoutes(
  server: FastifyTypebox,
  _options: FastifyPluginOptions,
  next: Parameters<FastifyPluginCallback>[2],
) {
  server.post(
    "/",
    {
      preHandler: [server.authenticate, server.requirePermission(permissions.WRITE_USERS)],
      schema: {
        tags: ["users"],
        description: "create users",
        body: CreateUserBody,
        response: {
          201: {
            description: "Successful response",
            type: "object",
            properties: { success: { type: "boolean" } },
          },
        },
      },
    },
    UserController.createUser,
  );

  next();
}
```

Rules:

- Type the server param as `FastifyTypebox` (from [common/types.ts](../../../apps/server/src/common/types.ts)) —
  this enables the TypeBox type provider so `schema` shapes are type-checked.
- Always pass `schema` with `tags`, `description`, request schemas (`body`/`params`/`querystring`),
  and a `response` map keyed by status code. Prefer referencing a TypeBox schema for responses; inline
  `{ success: boolean }` objects are acceptable for simple acknowledgements.
- The route handler is a controller function reference (`UserController.createUser`) — never inline
  business logic in the route.

## preHandler Guards

- `server.authenticate` — verifies JWT, populates `request.user`.
- `server.requirePermission(permissions.X)` — returns a preHandler enforcing a permission from
  [common/permissions.ts](../../../apps/server/src/common/permissions.ts).
- Compose as an array: `preHandler: [server.authenticate, server.requirePermission(permissions.WRITE_USERS)]`.
- `me`/self routes use only `[server.authenticate]`; admin routes add a `requirePermission` guard.

## Controllers

Controllers are plain async functions grouped into a single default-exported object. They orchestrate
models/services, throw typed errors, and shape the reply. They never build SQL.

```ts
import type { FastifyReply } from "fastify";
import { UserEmailAlreadyExists } from "../errors/auth-errors";
import UserModel from "../models/user-model";
import type { CreateUserRequest } from "../types/users";

async function createUser(request: CreateUserRequest, reply: FastifyReply) {
  const existing = await UserModel.getByEmail(request.server.knex, request.body.email);
  if (existing) {
    throw new UserEmailAlreadyExists();
  }
  await UserModel.create(request.server.knex, { /* ... */ });
  return reply.status(201).send({ success: true });
}

const UserController = { createUser };
export default UserController;
```

Rules:

- Get Knex via `request.server.knex` and pass it as the first arg to model functions.
- The request type is a `FastifyRequest<...>` alias from the feature's `types/` folder (see the
  [typebox skill](../typebox/SKILL.md) for how these are derived). Use `FastifyRequest`/`FastifyReply`
  directly only when there is no typed body/params (e.g. `getSelf`).
- Validate existence and business rules, then `throw` an `ApiError` subclass — do not return ad-hoc
  error replies.
- `return reply.send(...)` / `reply.status(n).send(...)`. Use `201` for creation, `204` for deletion.
- Controllers are `async`. When you call `reply.send(...)`, `return` it (e.g. `return reply.send(...)`).
  Per Fastify's promise-resolution rules, returning `reply` avoids race conditions between the
  returned value and `reply.send`. Never both `return value` and `reply.send(value)` in the same path.

## Feature Domain Boundaries

Each feature under [src/features/](../../../apps/server/src/features) is a self-contained domain. Keep
controllers and models importing only from **their own** feature.

- **No cross-feature imports** between domains. The single exception is `users` — other features may
  depend on it (auth/identity is foundational).
- When a feature needs shared logic or must reach beyond its own domain, express that through a
  **service** under [src/services/](../../../apps/server/src/services) (e.g. `email/`, `pagination/`),
  not by importing another feature's controller/model.
- Services are feature-agnostic, reusable modules with the same default-exported-object shape as
  controllers/models. Controllers orchestrate services; features never call into each other directly.


## Error Handling

- Throw subclasses of `ApiError` ([common/api-error.ts](../../../apps/server/src/common/api-error.ts)):

  ```ts
  export class UserNotFound extends ApiError {
    constructor() {
      super(404, "User not found.");
    }
  }
  ```

- The global handler in [server.ts](../../../apps/server/src/server.ts) turns TypeBox validation
  failures into `400` and serializes `ApiError` via its `statusCode`/`message`. Unknown errors become a
  generic `500`.
- Define feature-specific errors in the feature's `errors/` folder.

## Plugins

- Live in [src/plugins/](../../../apps/server/src/plugins), default-export a function wrapped in
  `fp(...)` from `fastify-plugin`, and `server.decorate(...)` shared resources.
- Register cleanup with `server.addHook("onClose", ...)` (e.g. `knex.destroy()`).

## Checklist for a New Endpoint

1. Add/extend TypeBox schemas in the feature's `schema/` (see the [typebox skill](../typebox/SKILL.md)).
2. Add the derived `FastifyRequest` alias in the feature's `types/`.
3. Add the controller function and include it in the default-exported controller object.
4. Add any new `ApiError` subclasses in the feature's `errors/`.
5. Register the route in the appropriate `routes/v1/...` file with `schema` + `preHandler` guards.
6. Add model functions for DB access (see the [knex skill](../knex/SKILL.md)).

## References

Official Fastify v5 documentation:

- [Routes](https://fastify.dev/docs/latest/Reference/Routes/) — route options, shorthand methods,
  `schema`, async/await & promise resolution, route prefixing.
- [Validation and Serialization](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/) —
  how `schema.body`/`params`/`querystring`/`response` drive AJV validation and `fast-json-stringify`.
- [Plugins](https://fastify.dev/docs/latest/Reference/Plugins/) — plugin scope, encapsulation, and why
  shared decorators must be wrapped with [`fastify-plugin`](https://github.com/fastify/fastify-plugin).
- [Decorators](https://fastify.dev/docs/latest/Reference/Decorators/) — `server.decorate(...)` for
  `knex`, `authenticate`, `requirePermission`.
- [Hooks](https://fastify.dev/docs/latest/Reference/Hooks/) — `preHandler` and lifecycle hooks.
- [Errors](https://fastify.dev/docs/latest/Reference/Errors/) — error handling and `setErrorHandler`.
- [`@fastify/type-provider-typebox`](https://github.com/fastify/fastify-type-provider-typebox) — the
  TypeBox type provider behind `FastifyTypebox`.
- [`@fastify/autoload`](https://github.com/fastify/fastify-autoload) — `dirNameRoutePrefix` autoloading.
