import { rand, randBoolean, randEmail, randUuid, randWord, seed } from "@ngneat/falso";
import * as bcrypt from "bcrypt";
import type { FastifyReply, FastifyRequest } from "fastify";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UserEmailAlreadyExists, UserNotFound } from "../errors/auth-errors";
import UserModel from "../models/user-model";
import type { User } from "../types/models";
import type {
  CreateUserRequest,
  DeleteUserRequest,
  EditUserRequest,
  GetPaginatedUsersRequest,
  GetUserRequest,
  UpdateUserPasswordRequest,
} from "../types/users";
import UserController from "./user-controller";

seed("user-controller-test");

vi.mock("../models/user-model");
vi.mock("bcrypt");

describe("UserController", () => {
  let mockKnex: { transaction: ReturnType<typeof vi.fn> };
  let mockReply: FastifyReply;

  beforeEach(() => {
    vi.clearAllMocks();

    mockKnex = {
      transaction: vi.fn((callback) => callback(mockKnex)),
    };

    mockReply = {
      send: vi.fn().mockReturnThis(),
      status: vi.fn().mockReturnThis(),
    } as unknown as FastifyReply;
  });

  describe("getSelf", () => {
    it("should return the authenticated user", async () => {
      const mockUser = {
        id: randUuid(),
        email: randWord(),
      } as User;
      const mockRequest = {
        server: { knex: mockKnex },
        user: { id: mockUser.id },
      } as unknown as FastifyRequest;

      vi.mocked(UserModel.getById).mockResolvedValue(mockUser);

      await UserController.getSelf(mockRequest, mockReply);

      expect(UserModel.getById).toHaveBeenCalledWith(mockKnex, mockUser.id);
      expect(mockReply.send).toHaveBeenCalledWith(mockUser);
    });
  });

  describe("createUser", () => {
    it("should hash the password, create the user, and return 201", async () => {
      const rawPassword = randWord();
      const firstName = randWord();
      const lastName = randWord();
      const requestBody = {
        email: `${randWord()}@example.com`,
        password: rawPassword,
        firstName,
        lastName,
        role: randWord(),
      };
      const mockRequest = {
        server: { knex: mockKnex },
        body: requestBody,
      } as unknown as CreateUserRequest;
      const hashedPassword = `${rawPassword}-hashed`;

      vi.mocked(UserModel.getByEmail).mockResolvedValue(null);
      (bcrypt.hash as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(hashedPassword);
      vi.mocked(UserModel.create).mockResolvedValue({
        id: randUuid(),
        ...requestBody,
        fullName: `${firstName} ${lastName}`,
        password: hashedPassword,
        isLive: true,
      } as User);

      await UserController.createUser(mockRequest, mockReply);

      expect(UserModel.getByEmail).toHaveBeenCalledWith(mockKnex, requestBody.email);
      expect(bcrypt.hash).toHaveBeenCalledWith(rawPassword, 10);
      expect(UserModel.create).toHaveBeenCalledWith(mockKnex, {
        ...requestBody,
        fullName: `${firstName} ${lastName}`,
        password: hashedPassword,
        isLive: true,
      });
      expect(mockReply.status).toHaveBeenCalledWith(201);
      expect(mockReply.send).toHaveBeenCalledWith({ success: true });
    });

    it("should throw UserEmailAlreadyExists when the email is already taken", async () => {
      const requestBody = {
        email: `${randWord()}@example.com`,
        password: randWord(),
        firstName: randWord(),
        lastName: randWord(),
        role: randWord(),
      };
      const mockRequest = {
        server: { knex: mockKnex },
        body: requestBody,
      } as unknown as CreateUserRequest;

      vi.mocked(UserModel.getByEmail).mockResolvedValue({ id: randUuid(), email: requestBody.email } as User);

      await expect(UserController.createUser(mockRequest, mockReply)).rejects.toThrow(UserEmailAlreadyExists);
      expect(UserModel.create).not.toHaveBeenCalled();
    });
  });

  describe("updateUser", () => {
    it("should update an existing user when email is not owned by another account", async () => {
      const userId = randUuid();
      const forwardRequest = {
        email: `${randWord()}@example.com`,
        password: randWord(),
        firstName: randWord(),
        lastName: randWord(),
        role: randWord(),
      };
      const mockUser = {
        id: userId,
        email: `${randWord()}@example.com`,
      } as User;
      const mockRequest = {
        server: { knex: mockKnex },
        params: { id: userId },
        body: forwardRequest,
      } as unknown as EditUserRequest;

      vi.mocked(UserModel.getById).mockResolvedValue(mockUser);
      vi.mocked(UserModel.getByEmail).mockResolvedValue(null);
      vi.mocked(UserModel.updateById).mockResolvedValue({
        ...mockUser,
        ...forwardRequest,
        fullName: `${forwardRequest.firstName} ${forwardRequest.lastName}`,
      } as unknown as User);

      await UserController.updateUser(mockRequest, mockReply);

      expect(UserModel.getById).toHaveBeenCalledWith(mockKnex, userId);
      expect(UserModel.getByEmail).toHaveBeenCalledWith(mockKnex, forwardRequest.email);
      expect(UserModel.updateById).toHaveBeenCalledWith(mockKnex, userId, {
        ...forwardRequest,
        fullName: `${forwardRequest.firstName} ${forwardRequest.lastName}`,
      });
      expect(mockReply.send).toHaveBeenCalledWith({ success: true });
    });

    it("should throw UserNotFound when the user does not exist", async () => {
      const mockRequest = {
        server: { knex: mockKnex },
        params: { id: randUuid() },
        body: {
          email: `${randWord()}@example.com`,
          password: randWord(),
          firstName: randWord(),
          lastName: randWord(),
          role: randWord(),
        },
      } as unknown as EditUserRequest;

      vi.mocked(UserModel.getById).mockResolvedValue(null);

      await expect(UserController.updateUser(mockRequest, mockReply)).rejects.toThrow(UserNotFound);
      expect(UserModel.updateById).not.toHaveBeenCalled();
    });

    it("should throw UserEmailAlreadyExists when another user already uses the email", async () => {
      const userId = randUuid();
      const email = randEmail();
      const requestBody = {
        email,
        password: randWord(),
        firstName: randWord(),
        lastName: randWord(),
        role: randWord(),
      };
      const mockRequest = {
        server: { knex: mockKnex },
        params: { id: userId },
        body: requestBody,
      } as unknown as EditUserRequest;

      vi.mocked(UserModel.getById).mockResolvedValue({ id: userId, email } as User);
      vi.mocked(UserModel.getByEmail).mockResolvedValue({ id: randUuid(), email: requestBody.email } as User);

      await expect(UserController.updateUser(mockRequest, mockReply)).rejects.toThrow(UserEmailAlreadyExists);
      expect(UserModel.updateById).not.toHaveBeenCalled();
    });
  });

  describe("getUser", () => {
    it("should return the requested user", async () => {
      const mockUser = {
        id: randUuid(),
        email: randEmail(),
      } as User;
      const mockRequest = {
        server: { knex: mockKnex },
        params: { id: mockUser.id },
      } as unknown as GetUserRequest;

      vi.mocked(UserModel.getById).mockResolvedValue(mockUser);

      await UserController.getUser(mockRequest, mockReply);

      expect(UserModel.getById).toHaveBeenCalledWith(mockKnex, mockUser.id);
      expect(mockReply.send).toHaveBeenCalledWith(mockUser);
    });

    it("should throw UserNotFound when the user does not exist", async () => {
      const mockRequest = {
        server: { knex: mockKnex },
        params: { id: randUuid() },
      } as unknown as GetUserRequest;

      vi.mocked(UserModel.getById).mockResolvedValue(null);

      await expect(UserController.getUser(mockRequest, mockReply)).rejects.toThrow(UserNotFound);
    });
  });

  describe("getPaginatedUsers", () => {
    it("should return paginated users from the model", async () => {
      const mockUsers = [
        { id: randUuid(), email: randEmail() } as User,
        { id: randUuid(), email: randEmail() } as User,
      ];
      const query = {
        pageSize: 10,
        pageNumber: 1,
        sortBy: rand(Object.values(["firstName", "role"])),
        sortOrder: rand(["asc", "desc"]),
        searchString: randWord(),
        role: randWord(),
        isLive: randBoolean(),
        isDeleted: randBoolean(),
      };
      const mockRequest = {
        server: { knex: mockKnex },
        query,
      } as unknown as GetPaginatedUsersRequest;

      vi.mocked(UserModel.getPaginatedUsers).mockResolvedValue(mockUsers);
      vi.mocked(UserModel.getPaginatedUsersTotal).mockResolvedValue(mockUsers.length);

      await UserController.getPaginatedUsers(mockRequest, mockReply);

      expect(UserModel.getPaginatedUsers).toHaveBeenCalledWith(mockKnex, {
        pageSize: query.pageSize,
        pageNumber: query.pageNumber,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
        searchString: query.searchString,
        role: query.role,
        isLive: query.isLive,
        isDeleted: query.isDeleted,
      });
      expect(UserModel.getPaginatedUsersTotal).toHaveBeenCalledWith(mockKnex, {
        pageSize: query.pageSize,
        pageNumber: query.pageNumber,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
        searchString: query.searchString,
        role: query.role,
        isLive: query.isLive,
        isDeleted: query.isDeleted,
      });
      expect(mockReply.send).toHaveBeenCalledWith({
        data: mockUsers,
        total: mockUsers.length,
        pageSize: query.pageSize,
        pageNumber: query.pageNumber,
        totalPages: 1,
      });
    });
  });

  describe("deleteUser", () => {
    const fixedDate = new Date("2026-01-01T00:00:00.000Z");

    beforeEach(() => {
      vi.useFakeTimers({ now: fixedDate });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("should soft-delete the user and return no content", async () => {
      const mockUser = {
        id: randUuid(),
        email: `${randWord()}@example.com`,
      } as User;
      const mockRequest = {
        server: { knex: mockKnex },
        params: { id: mockUser.id },
      } as unknown as DeleteUserRequest;

      vi.mocked(UserModel.getById).mockResolvedValue(mockUser);
      vi.mocked(UserModel.updateById).mockResolvedValue({
        ...mockUser,
        isLive: false,
        deletedAt: fixedDate,
      } as User);

      await UserController.deleteUser(mockRequest, mockReply);

      expect(UserModel.getById).toHaveBeenCalledWith(mockKnex, mockUser.id);
      expect(UserModel.updateById).toHaveBeenCalledWith(mockKnex, mockUser.id, {
        isLive: false,
        deletedAt: fixedDate,
      });
      expect(mockReply.status).toHaveBeenCalledWith(204);
      expect(mockReply.send).toHaveBeenCalledWith({ success: true });
    });

    it("should throw UserNotFound when the user does not exist", async () => {
      const mockRequest = {
        server: { knex: mockKnex },
        params: { id: randUuid() },
      } as unknown as DeleteUserRequest;

      vi.mocked(UserModel.getById).mockResolvedValue(null);

      await expect(UserController.deleteUser(mockRequest, mockReply)).rejects.toThrow(UserNotFound);
      expect(UserModel.updateById).not.toHaveBeenCalled();
    });
  });

  describe("updateUserPassword", () => {
    it("should hash the new password and update the user", async () => {
      const mockUser = {
        id: randUuid(),
        password: randWord(),
      } as User;
      const newPassword = randWord();
      const hashedPassword = `${newPassword}-hashed`;
      const mockRequest = {
        server: { knex: mockKnex },
        params: { id: mockUser.id },
        body: { password: newPassword },
      } as unknown as UpdateUserPasswordRequest;

      vi.mocked(UserModel.getById).mockResolvedValue(mockUser);
      (bcrypt.hash as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(hashedPassword);
      vi.mocked(UserModel.updateById).mockResolvedValue({
        ...mockUser,
        password: hashedPassword,
      } as User);

      await UserController.updateUserPassword(mockRequest, mockReply);

      expect(UserModel.getById).toHaveBeenCalledWith(mockKnex, mockUser.id);
      expect(bcrypt.hash).toHaveBeenCalledWith(newPassword, 10);
      expect(UserModel.updateById).toHaveBeenCalledWith(mockKnex, mockUser.id, {
        password: hashedPassword,
      });
      expect(mockReply.send).toHaveBeenCalledWith({ success: true });
    });

    it("should throw UserNotFound when the user does not exist", async () => {
      const mockRequest = {
        server: { knex: mockKnex },
        params: { id: randUuid() },
        body: { password: randWord() },
      } as unknown as UpdateUserPasswordRequest;

      vi.mocked(UserModel.getById).mockResolvedValue(null);

      await expect(UserController.updateUserPassword(mockRequest, mockReply)).rejects.toThrow(UserNotFound);
      expect(UserModel.updateById).not.toHaveBeenCalled();
    });
  });
});
