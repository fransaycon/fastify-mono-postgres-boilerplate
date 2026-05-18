import type { FastifyPluginCallback, FastifyPluginOptions, FastifyReply } from "fastify";
import type { FastifyTypebox } from "@/common/types";
import countriesList from "@/features/users/countries.json";
import { GetCountriesResponse } from "@/features/users/schema/countries-schema";

export default function countriesRoute(
  server: FastifyTypebox,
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
          200: GetCountriesResponse,
        },
      },
    },
    (_request, reply: FastifyReply) => {
      return reply.send(countriesList);
    },
  );

  next();
}
