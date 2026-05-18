import * as bcrypt from "bcrypt";
import { addMinutes } from "date-fns";
import type { FastifyReply, FastifyRequest } from "fastify";
import { v4 as uuidv4 } from "uuid";
import config from "@/config/index";
import EmailService from "@/services/email/email-service";
import {
  UserLoginFailed,
  UserNotFound,
  UserNotLive,
  UserOldPasswordDidNotMatch,
  UserPasswordResetAttemptsExceeded,
  UserPasswordResetRequestAlreadyClaimed,
  UserPasswordResetRequestExpired,
  UserPasswordResetRequestNotFound,
} from "../errors/auth-errors";
import PasswordResetModel from "../models/password-reset-model";
import UserModel from "../models/user-model";
import type {
  ChangeSelfPasswordRequest,
  UserForgotPasswordRequest,
  UserLoginRequest,
  UserResetPasswordRequest,
} from "../types/auth";
import type { User } from "../types/models";

function checkUserValidity(user: User | null): asserts user is User {
  if (!user) {
    throw new UserNotFound();
  }

  if (!user.isLive) {
    throw new UserNotLive();
  }
}

async function login(request: UserLoginRequest, reply: FastifyReply) {
  const { email, password } = request.body;

  const user = await UserModel.getByEmail(request.server.knex, email);
  checkUserValidity(user);

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    throw new UserLoginFailed();
  }

  const jwtPayload = {
    id: user.id,
    role: user.role,
  };

  const accessToken = await request.server.jwt.sign(jwtPayload, {
    expiresIn: config.jwt.accessTokenExpiry,
  });
  const refreshToken = await request.server.jwt.sign(jwtPayload, {
    expiresIn: config.jwt.refreshTokenExpiry,
  });

  return reply
    .setCookie("refreshToken", refreshToken, {
      domain: process.env.COOKIE_DOMAIN,
      path: "/v1/auth/refresh",
      secure: process.env.NODE_ENV !== "development",
      httpOnly: true,
      sameSite: "lax",
      signed: true,
      maxAge: 60 * 60 * 24 * 7,
    })
    .send({ accessToken, userId: user.id });
}

async function refresh(request: FastifyRequest, reply: FastifyReply) {
  const user = await UserModel.getById(request.server.knex, request.user.id);
  checkUserValidity(user);

  await UserModel.updateById(request.server.knex, user.id, {
    lastRefreshedAt: new Date(),
  });

  const accessToken = await request.server.jwt.sign(
    { id: user.id, role: user.role },
    { expiresIn: config.jwt.accessTokenExpiry },
  );

  return reply.send({ accessToken, userId: user.id });
}

async function logout(_request: FastifyRequest, reply: FastifyReply) {
  reply
    .clearCookie("refreshToken", {
      domain: process.env.COOKIE_DOMAIN,
      path: "/v1/auth/refresh",
      secure: process.env.NODE_ENV !== "development",
      httpOnly: true,
      sameSite: "lax",
      signed: true,
    })
    .status(204)
    .send({ success: true });
}

async function forgotPassword(request: UserForgotPasswordRequest, reply: FastifyReply) {
  const user = await UserModel.getByEmail(request.server.knex, request.body.email);
  checkUserValidity(user);

  const previousValidResetCount = await PasswordResetModel.getTotalValidResetsByUserId(request.server.knex, user.id);

  if (previousValidResetCount >= config.passwordReset.totalResetsPerUser) {
    throw new UserPasswordResetAttemptsExceeded();
  }

  const resetRecord = await PasswordResetModel.create(request.server.knex, {
    userId: user.id,
    token: uuidv4(),
    expiresAt: addMinutes(new Date(), config.passwordReset.tokenExpiryInMinutes),
  });

  await EmailService.sendForgotPassword(
    user.email,
    `${process.env.ASSET_FRONTEND_URL}/reset-password?token=${resetRecord.token}`,
  );

  return reply.status(204).send({ success: true });
}

async function resetPassword(request: UserResetPasswordRequest, reply: FastifyReply) {
  const { token, password } = request.body;

  await request.server.knex.transaction(async (trx) => {
    const passwordReset = await PasswordResetModel.getOneByTokenLock(trx, token);

    if (!passwordReset) {
      throw new UserPasswordResetRequestNotFound();
    }

    if (passwordReset.expiresAt <= new Date()) {
      throw new UserPasswordResetRequestExpired();
    }

    if (passwordReset.claimedAt) {
      throw new UserPasswordResetRequestAlreadyClaimed();
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await UserModel.updateById(trx, passwordReset.userId, {
      password: hashedPassword,
    });
    await PasswordResetModel.updateById(trx, passwordReset.id, {
      claimedAt: new Date(),
    });
  });

  return reply.status(204).send({ success: true });
}

async function changeSelfPassword(request: ChangeSelfPasswordRequest, reply: FastifyReply) {
  const { oldPassword, newPassword } = request.body;

  const user = await UserModel.getById(request.server.knex, request.user.id);
  checkUserValidity(user);

  const isMatch = await bcrypt.compare(oldPassword, user?.password || "");

  if (!isMatch) {
    throw new UserOldPasswordDidNotMatch();
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  await UserModel.updateById(request.server.knex, user.id, {
    password: hashedPassword,
  });

  return reply.status(204).send({ success: true });
}

const AuthController = {
  changeSelfPassword,
  forgotPassword,
  login,
  logout,
  refresh,
  resetPassword,
};

export default AuthController;
