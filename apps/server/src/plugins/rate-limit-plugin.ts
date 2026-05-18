import rateLimitPlugin from "@fastify/rate-limit";
import type { FastifyInstance, FastifyRequest } from "fastify";
import fp from "fastify-plugin";

async function rateLimit(server: FastifyInstance) {
  await server.register(rateLimitPlugin, {
    global: false,
    max: 100,
    timeWindow: "1 minute",
    keyGenerator: (request: FastifyRequest) => {
      return request.user?.id || request.ip;
    },
  });
}

export default fp(rateLimit);
