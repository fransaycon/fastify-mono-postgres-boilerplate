import fastifyCookiePlugin from "@fastify/cookie";
import type { FastifyInstance, FastifyPluginCallback, FastifyPluginOptions } from "fastify";
import fp from "fastify-plugin";

function cookiePlugin(
  server: FastifyInstance,
  _options: FastifyPluginOptions,
  next: Parameters<FastifyPluginCallback>[2],
) {
  server.register(fastifyCookiePlugin, {
    secret: process.env.COOKIE_SECRET_KEY,
    hook: "onRequest",
    parseOptions: {},
  });
  next();
}

export default fp(cookiePlugin);
