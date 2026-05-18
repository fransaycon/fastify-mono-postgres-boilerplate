import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";
import fastifyRawBody from "fastify-raw-body";

async function rawBodyPlugin(server: FastifyInstance) {
  await server.register(fastifyRawBody, {
    field: "rawBody",
    global: false,
    encoding: false,
    runFirst: true,
  });
}

export default fp(rawBodyPlugin);
