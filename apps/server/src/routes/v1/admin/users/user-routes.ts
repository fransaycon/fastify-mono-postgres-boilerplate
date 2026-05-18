import type { FastifyInstance, FastifyPluginCallback, FastifyPluginOptions } from "fastify";
import permissions from "@/common/permissions";
import UserController from "@/features/users/controllers/user-controller";
import userSchema from "@/features/users/schema/user-schema";
import { UserRole } from "@/features/users/types/models";
import { GetPaginatedUsersSortBy } from "@/features/users/types/users";
import PaginationService from "@/services/pagination/pagination-service";

export default function adminUserRoutes(
  server: FastifyInstance,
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
        body: {
          type: "object",
          properties: {
            email: { type: "string", format: "email" },
            password: { type: "string" },
            role: { type: "string" },
            firstName: { type: "string" },
            lastName: { type: "string" },
          },
          required: ["email", "password", "firstName", "lastName"],
        },
        response: {
          201: {
            description: "Successful response",
            type: "object",
            properties: {
              success: { type: "boolean" },
            },
          },
        },
      },
    },
    UserController.createUser as never,
  );

  server.get(
    "/",
    {
      preHandler: [server.authenticate, server.requirePermission(permissions.READ_USERS)],
      schema: {
        tags: ["users"],
        description: "get paginated users",
        querystring: {
          type: "object",
          properties: PaginationService.createPaginationQueryProperties(
            {
              searchString: { type: "string" },
              role: { type: "string", enum: Object.values(UserRole) },
              fromDateUnixTimestamp: { type: "number" },
              toDateUnixTimestamp: { type: "number" },
              isLive: { type: "boolean" },
              isDeleted: { type: "boolean" },
            },
            Object.values(GetPaginatedUsersSortBy),
          ),
        },
        response: {
          200: {
            description: "Successful response",
            type: "object",
            properties: PaginationService.createPaginationResponseProperties(userSchema),
          },
        },
      },
    },
    UserController.getPaginatedUsers as never,
  );

  server.get(
    "/:id",
    {
      preHandler: [server.authenticate, server.requirePermission(permissions.READ_USERS)],
      schema: {
        tags: ["users"],
        description: "get user by id",
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
          },
        },
        response: {
          200: {
            description: "Successful response",
            type: "object",
            properties: userSchema,
          },
        },
      },
    },
    UserController.getUser as never,
  );

  server.put(
    "/:id",
    {
      preHandler: [server.authenticate, server.requirePermission(permissions.WRITE_USERS)],
      schema: {
        tags: ["users"],
        description: "update users",
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
          },
        },
        body: {
          type: "object",
          properties: {
            email: { type: "string", format: "email" },
            role: { type: "string" },
            firstName: { type: "string" },
            lastName: { type: "string" },
            isLive: { type: "boolean" },
          },
          required: ["email", "firstName", "lastName", "isLive"],
        },
        response: {
          200: {
            description: "Successful response",
            type: "object",
            properties: {
              success: { type: "boolean" },
            },
          },
        },
      },
    },
    UserController.updateUser as never,
  );

  server.delete(
    "/:id",
    {
      preHandler: [server.authenticate, server.requirePermission(permissions.WRITE_USERS)],
      schema: {
        tags: ["users"],
        description: "delete users",
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
          },
        },
        response: {
          204: {
            description: "Successful response",
            type: "object",
            properties: {
              success: { type: "boolean" },
            },
          },
        },
      },
    },
    UserController.deleteUser as never,
  );

  server.patch(
    "/:id/password",
    {
      preHandler: [server.authenticate, server.requirePermission(permissions.WRITE_USERS)],
      schema: {
        tags: ["users"],
        description: "update user password",
        params: {
          type: "object",
          properties: {
            id: { type: "string" },
          },
          required: ["id"],
        },
        body: {
          type: "object",
          properties: {
            password: { type: "string" },
          },
          required: ["password"],
        },
        response: {
          200: {
            description: "Successful response",
            type: "object",
            properties: {
              success: { type: "boolean" },
            },
          },
        },
      },
    },
    UserController.updateUserPassword as never,
  );

  next();
}
