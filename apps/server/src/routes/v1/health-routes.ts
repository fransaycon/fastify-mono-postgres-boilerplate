import type { FastifyInstance, FastifyPluginCallback, FastifyPluginOptions } from "fastify";

export default function healthRoutes(
  server: FastifyInstance,
  _options: FastifyPluginOptions,
  next: Parameters<FastifyPluginCallback>[2],
) {
  server.get(
    "/",
    {
      schema: {
        tags: ["health"],
        description: "Check if API is ok and up and running. ;)",
        response: {
          200: {
            description: "Successful response",
            type: "object",
            properties: {
              status: { type: "string" },
            },
          },
        },
      },
    },
    async (_request, reply) => {
      return reply.send({ status: "ok" });
    },
  );

  next();
}
