import type { FastifyPluginCallback, FastifyPluginOptions } from "fastify";
import type { FastifyTypebox } from "@/common/types";
import rateLimit from "@/config/rate-limit";
import AuthController from "@/features/users/controllers/auth-controller";
import {
  ForgotPasswordBody,
  ForgotPasswordResponse,
  LoginBody,
  LoginResponse,
  LogoutResponse,
  RefreshResponse,
  ResetPasswordBody,
  ResetPasswordResponse,
} from "@/features/users/schema/auth-schema";

export default function authRoutes(
  server: FastifyTypebox,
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
        body: LoginBody,
        response: {
          200: LoginResponse,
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
          200: RefreshResponse,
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
        body: ForgotPasswordBody,
        response: {
          204: ForgotPasswordResponse,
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
        body: ResetPasswordBody,
        response: {
          204: ResetPasswordResponse,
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
          200: LogoutResponse,
        },
      },
    },
    AuthController.logout,
  );

  next();
}
