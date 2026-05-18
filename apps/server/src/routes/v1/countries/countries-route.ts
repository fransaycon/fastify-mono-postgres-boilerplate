import type { FastifyInstance, FastifyPluginCallback, FastifyPluginOptions, FastifyReply } from "fastify";
import countriesList from "@/features/users/countries.json";

export default function countriesRoute(
  server: FastifyInstance,
  _options: FastifyPluginOptions,
  next: Parameters<FastifyPluginCallback>[2],
) {
  server.get(
    "/",
    {
      schema: {
        tags: ["utils"],
        description: "get list of countries",
        response: {
          200: {
            description: "Successful response",
            type: "array",
            items: {
              type: "object",
              properties: {
                alpha2: { type: "string" },
                alpha3: { type: "string" },
                dialCode: { type: "string" },
                name: { type: "string" },
              },
            },
          },
        },
      },
    },
    (_request, reply: FastifyReply) => {
      return reply.send(countriesList);
    },
  );

  next();
}
