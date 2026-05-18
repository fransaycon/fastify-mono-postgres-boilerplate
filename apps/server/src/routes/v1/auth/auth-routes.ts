import type { FastifyInstance, FastifyPluginCallback, FastifyPluginOptions } from "fastify";
import rateLimit from "@/config/rate-limit";
import AuthController from "@/features/users/controllers/auth-controller";

export default function authRoutes(
  server: FastifyInstance,
  _options: FastifyPluginOptions,
  next: Parameters<FastifyPluginCallback>[2],
) {
  server.post(
    "/login",
    {
      config: {
        rateLimit: rateLimit.postNormal,
        audit: {
          type: "login",
        },
      },
      schema: {
        tags: ["auth"],
        description: "login user",
        body: {
          type: "object",
          properties: {
            email: {
              type: "string",
              format: "email",
              allOf: [{ transform: ["trim", "toLowerCase"] }],
            },
            password: {
              type: "string",
              allOf: [{ transform: ["trim"] }],
            },
          },
          required: ["email", "password"],
        },
        response: {
          200: {
            description: "Successful response",
            type: "object",
            properties: {
              accessToken: { type: "string" },
            },
          },
        },
      },
    },
    AuthController.login,
  );

  server.post(
    "/refresh",
    {
      config: {
        audit: {
          type: "login",
        },
      },
      preHandler: [server.authenticateCookie],
      schema: {
        tags: ["auth"],
        description: "refresh access token",
        response: {
          200: {
            description: "Successful response",
            type: "object",
            properties: {
              accessToken: { type: "string" },
            },
          },
        },
      },
    },
    AuthController.refresh,
  );

  server.post(
    "/forgot",
    {
      config: {
        rateLimit: rateLimit.postNormal,
        audit: {
          type: "normal",
        },
      },
      schema: {
        tags: ["auth"],
        description: "initiate forgot password",
        body: {
          type: "object",
          properties: {
            email: {
              type: "string",
              format: "email",
              allOf: [{ transform: ["trim"] }],
            },
            isAdmin: { type: "boolean", default: false },
          },
          required: ["email"],
        },
        response: {
          204: {
            description: "Successful response",
            type: "object",
            properties: {
              success: { type: "boolean" },
            },
          },
        },
      },
    },
    AuthController.forgotPassword,
  );

  server.post(
    "/reset",
    {
      config: {
        rateLimit: rateLimit.postCritical,
        audit: {
          type: "normal",
          censorBody: true,
        },
      },
      schema: {
        tags: ["auth"],
        description: "finalize forgot password",
        body: {
          type: "object",
          properties: {
            password: {
              type: "string",
              allOf: [{ transform: ["trim"] }],
            },
            token: {
              type: "string",
              allOf: [{ transform: ["trim"] }],
            },
          },
          required: ["password", "token"],
        },
        response: {
          204: {
            description: "Successful response",
            type: "object",
            properties: {
              success: { type: "boolean" },
            },
          },
        },
      },
    },
    AuthController.resetPassword,
  );

  server.post(
    "/logout",
    {
      config: {
        audit: {
          type: "normal",
        },
      },
      preHandler: [server.authenticate],
      schema: {
        tags: ["auth"],
        description: "logout user",
        response: {
          200: {
            description: "Successful response",
            type: "object",
            properties: {
              success: { type: "boolean" },
            },
          },
        },
      },
    },
    AuthController.logout,
  );

  next();
}
