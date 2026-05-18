import swagger, { type FastifyDynamicSwaggerOptions } from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import fp from "fastify-plugin";
import packageJson from "../../package.json";

export default fp<FastifyDynamicSwaggerOptions>(async (fastify) => {
  await fastify.register(swagger, {
    swagger: {
      info: {
        title: "Server API",
        description: "This is the api documentation for the server.",
        version: packageJson.version,
      },
      tags: [
        {
          name: "auth",
          description: "Endpoints for authentication.",
        },
        {
          name: "users",
          description: "Endpoints for user information and registration.",
        },
      ],
      securityDefinitions: {
        bearerAuth: {
          type: "apiKey",
          name: "Authorization",
          in: "header",
          description: "JWT Authorization header using the Bearer scheme",
        },
      },
      security: [
        {
          bearerAuth: [],
        },
      ],
      responses: {
        429: {
          description: "Too Many Requests",
        },
      },
    },
  });
  await fastify.register(swaggerUi, {
    routePrefix: "/documentation",
    uiConfig: {
      docExpansion: "full",
      deepLinking: false,
    },
    uiHooks: {
      onRequest: (_request, _reply, next) => {
        next();
      },
      preHandler: (_request, _reply, next) => {
        next();
      },
    },
    staticCSP: true,
    transformStaticCSP: (header) => header,
  });
});
