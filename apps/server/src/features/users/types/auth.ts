import type { FastifyRequest } from "fastify";

export type UserCredentials = {
  email: string;
  password: string;
};

export type UserLoginRequest = FastifyRequest<{
  Body: UserCredentials;
}>;

export type UserForgotPasswordRequest = FastifyRequest<{
  Body: {
    email: string;
    isAdmin: boolean;
  };
}>;

export type UserResetPasswordRequest = FastifyRequest<{
  Body: {
    password: string;
    token: string;
  };
}>;

export type ChangeSelfPasswordRequest = FastifyRequest<{
  Body: {
    oldPassword: string;
    newPassword: string;
  };
}>;
