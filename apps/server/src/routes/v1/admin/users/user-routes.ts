import type { FastifyPluginCallback, FastifyPluginOptions } from "fastify";
import permissions from "@/common/permissions";
import type { FastifyTypebox } from "@/common/types";
import UserController from "@/features/users/controllers/user-controller";
import {
  CreateUserBody,
  DeleteUserParams,
  EditUserBody,
  EditUserParams,
  GetUserParams,
  GetUserResponse,
  GetUsersQuery,
  GetUsersResponse,
  UpdateUserPasswordBody,
  UpdateUserPasswordParams,
} from "@/features/users/schema/user-schema";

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
            properties: {
              success: { type: "boolean" },
            },
          },
        },
      },
    },
    UserController.createUser,
  );

  server.get(
    "/",
    {
      preHandler: [server.authenticate, server.requirePermission(permissions.READ_USERS)],
      schema: {
        tags: ["users"],
        description: "get paginated users",
        querystring: GetUsersQuery,
        response: {
          200: GetUsersResponse,
        },
      },
    },
    UserController.getPaginatedUsers,
  );

  server.get(
    "/:id",
    {
      preHandler: [server.authenticate, server.requirePermission(permissions.READ_USERS)],
      schema: {
        tags: ["users"],
        description: "get user by id",
        params: GetUserParams,
        response: {
          200: GetUserResponse,
        },
      },
    },
    UserController.getUser,
  );

  server.put(
    "/:id",
    {
      preHandler: [server.authenticate, server.requirePermission(permissions.WRITE_USERS)],
      schema: {
        tags: ["users"],
        description: "update users",
        params: EditUserParams,
        body: EditUserBody,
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
    UserController.updateUser,
  );

  server.delete(
    "/:id",
    {
      preHandler: [server.authenticate, server.requirePermission(permissions.WRITE_USERS)],
      schema: {
        tags: ["users"],
        description: "delete users",
        params: DeleteUserParams,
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
    UserController.deleteUser,
  );

  server.patch(
    "/:id/password",
    {
      preHandler: [server.authenticate, server.requirePermission(permissions.WRITE_USERS)],
      schema: {
        tags: ["users"],
        description: "update user password",
        params: UpdateUserPasswordParams,
        body: UpdateUserPasswordBody,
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
    UserController.updateUserPassword,
  );

  next();
}
