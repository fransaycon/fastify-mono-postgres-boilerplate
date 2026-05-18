import type { JWT } from "@fastify/jwt";
import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";
import type {
  FastifyBaseLogger,
  FastifyInstance,
  RawReplyDefaultExpression,
  RawRequestDefaultExpression,
  RawServerDefault,
} from "fastify";
import type Redis from "ioredis";
import type { Knex } from "knex";
import type { User } from "../features/users/types/models";
import type permissions from "./permissions";

export type FastifyTypebox = FastifyInstance<
  RawServerDefault,
  RawRequestDefaultExpression<RawServerDefault>,
  RawReplyDefaultExpression<RawServerDefault>,
  FastifyBaseLogger,
  TypeBoxTypeProvider
>;

declare namespace NodeJS {
  interface ProcessEnv {
    ASSET_FRONTEND_URL: string;
    COOKIE_DOMAIN: string;
    COOKIE_SECRET_KEY: string;
    CORS_ORIGIN: string;
    DATABASE_URL: string;
    JWT_SECRET_KEY: string;
    NODE_ENV: "development" | "production" | "test" | "staging";
    SENDGRID_API_KEY: string;
    UPLOADCARE_PUBLIC_KEY: string;
    UPLOADCARE_SECRET_KEY: string;
  }
}

declare module "fastify" {
  interface FastifyRequest {
    jwt: JWT;
  }

  interface FastifyContextConfig {
    audit?: {
      type: "normal" | "view" | "login";
      viewType?: "design" | "moodboard" | "trend";
      censorBody?: boolean;
    };
  }

  interface FastifyInstance {
    knex: Knex;
    redisQueue: Redis;
    redisCache: Redis;
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    authenticateCookie: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    requirePermission: (
      permission: (typeof permissions)[keyof typeof permissions],
    ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

export type UUID<T> = string & { __brand: T };

type UserPayload = {
  id: User["id"];
  role: string;
};

declare module "@fastify/jwt" {
  interface FastifyJWT {
    user: UserPayload;
  }
}
