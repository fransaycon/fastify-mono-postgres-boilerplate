import fastifyJwtPlugin from "@fastify/jwt";
import type { FastifyInstance, FastifyRequest } from "fastify";
import fp from "fastify-plugin";
import permissions from "@/common/permissions";
import { UserAccessDenied } from "@/features/users/errors/auth-errors";
import { UserRole } from "@/features/users/types/models";

const PERMISSION_MAP: Record<string, string[]> = {
  [UserRole.ADMIN]: Object.values(permissions),
  [UserRole.USER]: [permissions.READ_USERS],
};

function jwtPlugin(server: FastifyInstance) {
  if (!process.env.JWT_SECRET_KEY) {
    throw new Error("JWT_SECRET_KEY is required");
  }

  server.register(fastifyJwtPlugin, {
    secret: process.env.JWT_SECRET_KEY,
    cookie: {
      cookieName: "refreshToken",
      signed: true,
    },
  });

  server.decorate("authenticate", async (request: FastifyRequest) => {
    try {
      await request.jwtVerify();
    } catch (_err) {
      throw new UserAccessDenied();
    }
  });

  server.decorate("authenticateCookie", async (request, _reply) => {
    try {
      await request.jwtVerify({ onlyCookie: true });
    } catch (_err) {
      throw new UserAccessDenied();
    }
  });

  server.decorate("requirePermission", (permission: (typeof permissions)[keyof typeof permissions]) => {
    return async (request: FastifyRequest, _reply) => {
      if (!request.user || !PERMISSION_MAP[request.user.role].includes(permission)) {
        throw new UserAccessDenied();
      }
    };
  });
}

export default fp(jwtPlugin);
