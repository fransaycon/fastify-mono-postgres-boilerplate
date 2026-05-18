import { randUuid, randWord, seed } from "@ngneat/falso";
import * as bcrypt from "bcrypt";
import { addMinutes } from "date-fns";
import type { FastifyReply, FastifyRequest } from "fastify";
import { v4 as uuidv4 } from "uuid";
import { beforeEach, describe, expect, it, vi } from "vitest";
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
import type { PasswordReset, User } from "../types/models";
import AuthController from "./auth-controller";

seed("auth-controller-test");

vi.mock("../models/user-model");
vi.mock("../models/password-reset-model");
vi.mock("@/services/email/email-service");
vi.mock("bcrypt");

describe("AuthController", () => {
  let mockKnex: { transaction: ReturnType<typeof vi.fn> };
  let mockReply: FastifyReply;

  beforeEach(() => {
    vi.clearAllMocks();

    mockKnex = {
      transaction: vi.fn((callback) => callback(mockKnex)),
    };

    mockReply = {
      clearCookie: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
      setCookie: vi.fn().mockReturnThis(),
      status: vi.fn().mockReturnThis(),
    } as unknown as FastifyReply;
  });

  describe("login", () => {
    it("should sign tokens and set refresh cookie when credentials are valid", async () => {
      const rawPassword = randWord();
      const mockUser = {
        id: randUuid(),
        role: randWord(),
        email: randWord(),
        password: randWord(),
        isLive: true,
      } as User;

      const fakeAccessToken = randWord();
      const fakeRefreshToken = randWord();
      const mockRequest = {
        server: {
          knex: mockKnex,
          jwt: {
            sign: vi.fn().mockReturnValueOnce(fakeAccessToken).mockReturnValueOnce(fakeRefreshToken),
          },
        },
        body: {
          email: mockUser.email,
          password: rawPassword,
        },
      } as unknown as UserLoginRequest;

      vi.mocked(UserModel.getByEmail).mockResolvedValue(mockUser);
      (bcrypt.compare as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(true);

      await AuthController.login(mockRequest, mockReply);

      expect(UserModel.getByEmail).toHaveBeenCalledWith(mockKnex, mockUser.email);
      expect(mockReply.setCookie).toHaveBeenCalledWith(
        "refreshToken",
        fakeRefreshToken,
        expect.objectContaining({
          path: "/v1/auth/refresh",
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith({
        accessToken: fakeAccessToken,
        userId: mockUser.id,
      });
    });

    it("should throw UserLoginFailed when password does not match", async () => {
      const mockUser = {
        id: randUuid(),
        role: randWord(),
        email: randWord(),
        password: "hashed-wrong-password",
        isLive: true,
      } as User;
      const mockRequest = {
        server: { knex: mockKnex, jwt: { sign: vi.fn() } },
        body: { email: mockUser.email, password: randWord() },
      } as unknown as UserLoginRequest;

      vi.mocked(UserModel.getByEmail).mockResolvedValue(mockUser);
      (bcrypt.compare as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(false);

      await expect(AuthController.login(mockRequest, mockReply)).rejects.toThrow(UserLoginFailed);
      expect(mockReply.send).not.toHaveBeenCalled();
    });

    it("should throw UserNotFound when no user exists for the provided email", async () => {
      const mockRequest = {
        server: { knex: mockKnex, jwt: { sign: vi.fn() } },
        body: { email: randWord(), password: randWord() },
      } as unknown as UserLoginRequest;

      vi.mocked(UserModel.getByEmail).mockResolvedValue(null);

      await expect(AuthController.login(mockRequest, mockReply)).rejects.toThrow(UserNotFound);
      expect(mockReply.send).not.toHaveBeenCalled();
    });

    it("should throw UserNotLive when the user account is not live", async () => {
      const mockUser = {
        id: randUuid(),
        role: randWord(),
        email: randWord(),
        password: "hashed-disabled-password",
        isLive: false,
      } as User;
      const mockRequest = {
        server: { knex: mockKnex, jwt: { sign: vi.fn() } },
        body: { email: mockUser.email, password: randWord() },
      } as unknown as UserLoginRequest;

      vi.mocked(UserModel.getByEmail).mockResolvedValue(mockUser);

      await expect(AuthController.login(mockRequest, mockReply)).rejects.toThrow(UserNotLive);
      expect(mockReply.send).not.toHaveBeenCalled();
    });
  });

  describe("refresh", () => {
    const fixedDate = new Date("2026-01-01T00:00:00.000Z");

    beforeEach(() => {
      vi.useFakeTimers({ now: fixedDate });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("should refresh access token when user is valid", async () => {
      const mockUser = {
        id: randUuid(),
        role: randWord(),
        isLive: true,
      } as User;
      const fakeAccessToken = randWord();
      const mockRequest = {
        server: {
          knex: mockKnex,
          jwt: { sign: vi.fn().mockResolvedValue(fakeAccessToken) },
        },
        user: { id: mockUser.id },
      } as unknown as FastifyRequest;

      vi.mocked(UserModel.getById).mockResolvedValue(mockUser);
      vi.mocked(UserModel.updateById).mockResolvedValue(mockUser);

      await AuthController.refresh(mockRequest, mockReply);

      expect(UserModel.getById).toHaveBeenCalledWith(mockKnex, mockUser.id);
      expect(UserModel.updateById).toHaveBeenCalledWith(mockKnex, mockUser.id, {
        lastRefreshedAt: fixedDate,
      });
      expect(mockReply.send).toHaveBeenCalledWith({ accessToken: fakeAccessToken, userId: mockUser.id });
    });

    it("should throw UserNotFound when refresh user does not exist", async () => {
      const mockRequest = {
        server: { knex: mockKnex, jwt: { sign: vi.fn() } },
        user: { id: randUuid() },
      } as unknown as FastifyRequest;

      vi.mocked(UserModel.getById).mockResolvedValue(null);

      await expect(AuthController.refresh(mockRequest, mockReply)).rejects.toThrow(UserNotFound);
    });

    it("should throw UserNotLive when refresh user is not live", async () => {
      const mockUser = {
        id: randUuid(),
        role: randWord(),
        isLive: false,
      } as User;
      const mockRequest = {
        server: { knex: mockKnex, jwt: { sign: vi.fn() } },
        user: { id: mockUser.id },
      } as unknown as FastifyRequest;

      vi.mocked(UserModel.getById).mockResolvedValue(mockUser);

      await expect(AuthController.refresh(mockRequest, mockReply)).rejects.toThrow(UserNotLive);
    });
  });

  describe("logout", () => {
    it("should clear the refresh cookie and return no content", async () => {
      await AuthController.logout({} as unknown as FastifyRequest, mockReply);

      expect(mockReply.clearCookie).toHaveBeenCalledWith(
        "refreshToken",
        expect.objectContaining({
          path: "/v1/auth/refresh",
        }),
      );
      expect(mockReply.status).toHaveBeenCalledWith(204);
      expect(mockReply.send).toHaveBeenCalledWith({ success: true });
    });
  });

  describe("forgotPassword", () => {
    it("should create a reset record and send a forgot password email", async () => {
      const mockUser = {
        id: randUuid(),
        email: `${randWord()}@example.com`,
        isLive: true,
      };
      const mockReset = {
        id: randUuid(),
        token: uuidv4(),
        userId: mockUser.id,
        expiresAt: addMinutes(new Date(), 30),
      };
      const mockRequest = {
        server: { knex: mockKnex },
        body: { email: mockUser.email, isAdmin: false },
      } as unknown as UserForgotPasswordRequest;
      vi.mocked(UserModel.getByEmail).mockResolvedValue(mockUser as unknown as User);
      vi.mocked(PasswordResetModel.getTotalValidResetsByUserId).mockResolvedValue(0);
      vi.mocked(PasswordResetModel.create).mockResolvedValue(mockReset as unknown as PasswordReset);
      vi.mocked(EmailService.sendForgotPassword).mockResolvedValue();

      await AuthController.forgotPassword(mockRequest, mockReply);

      expect(PasswordResetModel.create).toHaveBeenCalledWith(
        mockKnex,
        expect.objectContaining({
          userId: mockUser.id,
        }),
      );
      expect(EmailService.sendForgotPassword).toHaveBeenCalledWith(
        mockUser.email,
        `${process.env.ASSET_FRONTEND_URL}/reset-password?token=${mockReset.token}`,
      );
      expect(mockReply.status).toHaveBeenCalledWith(204);
      expect(mockReply.send).toHaveBeenCalledWith({ success: true });
    });

    it("should throw UserPasswordResetAttemptsExceeded when reset limit is reached", async () => {
      const mockUser = {
        id: randUuid(),
        email: `${randWord()}@example.com`,
        isLive: true,
      };
      const mockRequest = {
        server: { knex: mockKnex },
        body: { email: mockUser.email, isAdmin: false },
      } as unknown as UserForgotPasswordRequest;
      vi.mocked(UserModel.getByEmail).mockResolvedValue(mockUser as unknown as User);
      vi.mocked(PasswordResetModel.getTotalValidResetsByUserId).mockResolvedValue(3);

      await expect(AuthController.forgotPassword(mockRequest, mockReply)).rejects.toThrow(
        UserPasswordResetAttemptsExceeded,
      );
      expect(EmailService.sendForgotPassword).not.toHaveBeenCalled();
    });
  });

  describe("resetPassword", () => {
    const fixedDate = new Date("2026-01-01T00:00:00.000Z");

    beforeEach(() => {
      vi.useFakeTimers({ now: fixedDate });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("should update user password and mark reset record claimed", async () => {
      const mockResetRecord = {
        id: randUuid(),
        userId: randUuid(),
        token: uuidv4(),
        expiresAt: addMinutes(new Date(), 30),
        claimedAt: null,
      };
      const mockRequest = {
        server: { knex: mockKnex },
        body: { token: mockResetRecord.token, password: randWord() },
      } as unknown as UserResetPasswordRequest;

      vi.mocked(PasswordResetModel.getOneByTokenLock).mockResolvedValue(mockResetRecord as unknown as PasswordReset);
      vi.mocked(UserModel.updateById).mockResolvedValue({} as unknown as User);
      vi.mocked(PasswordResetModel.updateById).mockResolvedValue({} as unknown as PasswordReset);
      (bcrypt.hash as unknown as ReturnType<typeof vi.fn>).mockResolvedValue("new-hashed-password");

      await AuthController.resetPassword(mockRequest, mockReply);

      expect(PasswordResetModel.getOneByTokenLock).toHaveBeenCalledWith(mockKnex, mockResetRecord.token);
      expect(UserModel.updateById).toHaveBeenCalledWith(mockKnex, mockResetRecord.userId, {
        password: "new-hashed-password",
      });
      expect(PasswordResetModel.updateById).toHaveBeenCalledWith(mockKnex, mockResetRecord.id, {
        claimedAt: fixedDate,
      });
      expect(mockReply.status).toHaveBeenCalledWith(204);
      expect(mockReply.send).toHaveBeenCalledWith({ success: true });
    });

    it("should throw UserPasswordResetRequestNotFound when reset token is invalid", async () => {
      const mockRequest = {
        server: { knex: mockKnex },
        body: { token: randUuid(), password: randWord() },
      } as unknown as UserResetPasswordRequest;

      vi.mocked(PasswordResetModel.getOneByTokenLock).mockResolvedValue(null);

      await expect(AuthController.resetPassword(mockRequest, mockReply)).rejects.toThrow(
        UserPasswordResetRequestNotFound,
      );
    });

    it("should throw UserPasswordResetRequestExpired when reset token has expired", async () => {
      const mockResetRecord = {
        id: randUuid(),
        userId: randUuid(),
        token: uuidv4(),
        expiresAt: addMinutes(new Date(), -5),
        claimedAt: null,
      };
      const mockRequest = {
        server: { knex: mockKnex },
        body: { token: mockResetRecord.token, password: randWord() },
      } as unknown as UserResetPasswordRequest;

      vi.mocked(PasswordResetModel.getOneByTokenLock).mockResolvedValue(mockResetRecord as unknown as PasswordReset);

      await expect(AuthController.resetPassword(mockRequest, mockReply)).rejects.toThrow(
        UserPasswordResetRequestExpired,
      );
    });

    it("should throw UserPasswordResetRequestAlreadyClaimed when reset token is already claimed", async () => {
      const mockResetRecord = {
        id: randUuid(),
        userId: randUuid(),
        token: uuidv4(),
        expiresAt: addMinutes(new Date(), 30),
        claimedAt: new Date(),
      };
      const mockRequest = {
        server: { knex: mockKnex },
        body: { token: mockResetRecord.token, password: randWord() },
      } as unknown as UserResetPasswordRequest;

      vi.mocked(PasswordResetModel.getOneByTokenLock).mockResolvedValue(mockResetRecord as unknown as PasswordReset);

      await expect(AuthController.resetPassword(mockRequest, mockReply)).rejects.toThrow(
        UserPasswordResetRequestAlreadyClaimed,
      );
    });
  });

  describe("changeSelfPassword", () => {
    it("should update the password when the old password matches", async () => {
      const oldPassword = randWord();
      const mockUser = {
        id: randUuid(),
        password: randWord(),
        isLive: true,
      } as User;
      const mockRequest = {
        server: { knex: mockKnex },
        user: { id: mockUser.id },
        body: { oldPassword, newPassword: randWord() },
      } as unknown as ChangeSelfPasswordRequest;

      const fakeHashedPassword = randWord();

      vi.mocked(UserModel.getById).mockResolvedValue(mockUser);
      (bcrypt.compare as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(true);
      (bcrypt.hash as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(fakeHashedPassword);
      vi.mocked(UserModel.updateById).mockResolvedValue(mockUser as unknown as User);

      await AuthController.changeSelfPassword(mockRequest, mockReply);

      expect(UserModel.getById).toHaveBeenCalledWith(mockKnex, mockUser.id);
      expect(bcrypt.compare).toHaveBeenCalledWith(mockRequest.body.oldPassword, mockUser.password);
      expect(UserModel.updateById).toHaveBeenCalledWith(mockKnex, mockUser.id, {
        password: fakeHashedPassword,
      });
      expect(mockReply.status).toHaveBeenCalledWith(204);
      expect(mockReply.send).toHaveBeenCalledWith({ success: true });
    });

    it("should throw UserOldPasswordDidNotMatch when the old password is incorrect", async () => {
      const mockUser = {
        id: randUuid(),
        password: randWord(),
        isLive: true,
      };
      const mockRequest = {
        server: { knex: mockKnex },
        user: { id: mockUser.id },
        body: { oldPassword: randWord(), newPassword: randWord() },
      } as unknown as ChangeSelfPasswordRequest;

      vi.mocked(UserModel.getById).mockResolvedValue(mockUser as unknown as User);
      (bcrypt.compare as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(false);

      await expect(AuthController.changeSelfPassword(mockRequest, mockReply)).rejects.toThrow(
        UserOldPasswordDidNotMatch,
      );
      expect(UserModel.updateById).not.toHaveBeenCalled();
    });
  });
});
