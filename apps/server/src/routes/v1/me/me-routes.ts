import type { FastifyPluginCallback, FastifyPluginOptions } from "fastify";
import type { FastifyTypebox } from "@/common/types";
import AuthController from "@/features/users/controllers/auth-controller";
import UserController from "@/features/users/controllers/user-controller";
import { ChangeSelfPasswordBody, ChangeSelfPasswordResponse } from "@/features/users/schema/auth-schema";
import { GetSelfResponse } from "@/features/users/schema/me-schema";

export default function meRoutes(
  server: FastifyTypebox,
  _options: FastifyPluginOptions,
  next: Parameters<FastifyPluginCallback>[2],
) {
  server.get(
    "/",
    {
      preHandler: [server.authenticate],
      schema: {
        tags: ["self"],
        description: "get your own details",
        response: {
          200: GetSelfResponse,
        },
      },
    },
    UserController.getSelf,
  );

  server.patch(
    "/password",
    {
      preHandler: [server.authenticate],
      schema: {
        tags: ["self"],
        description: "change your own password",
        body: ChangeSelfPasswordBody,
        response: {
          204: ChangeSelfPasswordResponse,
        },
      },
    },
    AuthController.changeSelfPassword,
  );

  next();
}
