import fastifyCorsPlugin from "@fastify/cors";
import type { FastifyInstance, FastifyPluginCallback, FastifyPluginOptions } from "fastify";
import fp from "fastify-plugin";

function corsPlugin(
  server: FastifyInstance,
  _options: FastifyPluginOptions,
  next: Parameters<FastifyPluginCallback>[2],
) {
  if (!process.env.CORS_ORIGIN) {
    throw new Error("CORS_ORIGIN environment variable is not set");
  }
  server.register(fastifyCorsPlugin, {
    origin: process.env.CORS_ORIGIN.split(","),
    credentials: true,
    methods: ["POST", "GET", "PUT", "DELETE", "PATCH", "OPTIONS"],
  });
  next();
}
export default fp(corsPlugin);
