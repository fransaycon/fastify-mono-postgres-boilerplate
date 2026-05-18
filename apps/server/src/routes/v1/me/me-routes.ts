import type { FastifyInstance, FastifyPluginCallback, FastifyPluginOptions } from "fastify";
import UserController from "@/features/users/controllers/user-controller";

export default function meRoutes(
  server: FastifyInstance,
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
          200: {
            description: "Successful response",
            type: "object",
            properties: {
              firstName: {
                type: "string",
              },
              lastName: {
                type: "string",
              },
              fullName: {
                type: "string",
              },
              role: {
                type: "string",
              },
              lastRefreshedAt: {
                type: "string",
              },
            },
          },
        },
      },
    },
    UserController.getSelf,
  );

  next();
}
