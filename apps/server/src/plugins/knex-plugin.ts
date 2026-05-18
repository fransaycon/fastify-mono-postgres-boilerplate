import type { FastifyInstance, FastifyPluginCallback, FastifyPluginOptions } from "fastify";
import fp from "fastify-plugin";
import knex from "knex";

function knexPlugin(
  server: FastifyInstance,
  _options: FastifyPluginOptions,
  next: Parameters<FastifyPluginCallback>[2],
) {
  const knexConnection = knex({
    client: "pg",
    connection: process.env.DATABASE_URL,
  });

  server.decorate("knex", knexConnection);

  server.addHook("onClose", (instance, done) => {
    if (instance.knex === knexConnection) {
      instance.knex.destroy();
    }
    done();
  });

  next();
}

export default fp(knexPlugin);
