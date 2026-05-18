import path from "node:path";
import { fileURLToPath } from "node:url";
import fastifyAutoload from "@fastify/autoload";
import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";
import ajvKeywords from "ajv-keywords";
import Fastify from "fastify";
import countries from "@/features/users/countries.json";
import type ApiError from "./common/api-error";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function createServer() {
  const server = Fastify({
    ajv: {
      customOptions: {
        coerceTypes: "array" as const,
      },
      plugins: [[ajvKeywords as never, ["transform"] as never]],
      onCreate: (ajv) => {
        ajv.addKeyword({
          keyword: "startsWithDialCode",
          type: "string",
          validate: (schema, data, _parentSchema, dataCxt) => {
            if (!schema) return true;

            const countryName = dataCxt?.parentData?.countryName;
            if (!countryName) return false;

            const countryObj = countries.find((c) => c.name === countryName);
            if (!countryObj) {
              return true;
            }

            return data.startsWith(countryObj.dialCode);
          },
          errors: false,
        });
      },
    },
  }).withTypeProvider<TypeBoxTypeProvider>();

  server.register(fastifyAutoload, {
    dir: path.join(__dirname, "plugins"),
  });

  server.register(fastifyAutoload, {
    dir: path.join(__dirname, "routes"),
    dirNameRoutePrefix: true,
  });

  server.setErrorHandler((error: ApiError & { validation: unknown }, _request, reply) => {
    if (error.validation) {
      reply.status(400).send(error.validation);
    } else {
      if (!error.statusCode) {
        console.error(error);
      }
      reply.status(error.statusCode || 500).send({
        message: error.statusCode ? error.message : "Something went wrong. Please try again.",
      });
    }
  });

  return server;
}

export default createServer;
