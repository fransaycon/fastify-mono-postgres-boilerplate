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
      onRequest: (request, reply, next) => {
        const authHeader = request.headers.authorization;

        if (!authHeader?.startsWith("Basic ")) {
          reply
            .code(401)
            .header("WWW-Authenticate", 'Basic realm="Swagger Documentation"')
            .send("Authentication required");
          return;
        }

        const base64Credentials = authHeader.split(" ")[1];
        const credentials = Buffer.from(base64Credentials, "base64").toString("utf-8");
        const [username, password] = credentials.split(":");

        const validUsername = process.env.SWAGGER_USERNAME || "admin";
        const validPassword = process.env.SWAGGER_PASSWORD || "password";

        if (username !== validUsername || password !== validPassword) {
          reply.code(401).header("WWW-Authenticate", 'Basic realm="Swagger Documentation"').send("Invalid credentials");
          return;
        }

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
