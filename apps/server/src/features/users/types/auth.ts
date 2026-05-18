import type { FastifyRequest } from "fastify";
import type { Static } from "typebox";
import type { ChangeSelfPasswordBody, ForgotPasswordBody, LoginBody, ResetPasswordBody } from "../schema/auth-schema";

export type UserLoginRequest = FastifyRequest<{
  Body: Static<typeof LoginBody>;
}>;

export type UserForgotPasswordRequest = FastifyRequest<{
  Body: Static<typeof ForgotPasswordBody>;
}>;

export type UserResetPasswordRequest = FastifyRequest<{
  Body: Static<typeof ResetPasswordBody>;
}>;

export type ChangeSelfPasswordRequest = FastifyRequest<{
  Body: Static<typeof ChangeSelfPasswordBody>;
}>;
