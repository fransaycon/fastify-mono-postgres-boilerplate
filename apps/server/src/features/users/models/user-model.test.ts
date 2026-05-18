import { randEmail, randUuid, randWord, seed } from "@ngneat/falso";
import type { Knex } from "knex";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UUID } from "@/common/types";
import { type User, UserRole } from "../types/models";
import { GetPaginatedUsersSortBy } from "../types/users";
import UserModel from "./user-model";

seed("user-model-test");

describe("UserModel", () => {
  let knex: Knex;
  const randomUserId = () => randUuid() as unknown as UUID<"UserId">;
  const fixedDate = new Date("2026-01-01T00:00:00.000Z");

  async function _createUser(overrides: Partial<User> = {}) {
    const [user] = await knex("users")
      .insert({
        email: randEmail(),
        password: randWord(),
        role: UserRole.USER,
        isLive: true,
        firstName: randWord(),
        lastName: randWord(),
        fullName: `${randWord()} ${randWord()}`,
        ...overrides,
      })
      .returning("*");

    return user as User;
  }

  beforeEach(async () => {
    vi.useFakeTimers({ now: fixedDate });
    knex = global.db;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("create", () => {
    it("should create a new user", async () => {
      const payload = {
        email: randEmail(),
        password: randWord(),
        role: UserRole.USER,
        isLive: true,
        firstName: randWord(),
        lastName: randWord(),
        fullName: `${randWord()} ${randWord()}`,
      };

      const result = await UserModel.create(knex, payload);

      expect(result).toMatchObject(payload);
      expect(result.id).toBeDefined();
    });
  });

  describe("getById", () => {
    it("should return a user by id", async () => {
      const payload = {
        email: randEmail(),
        password: randWord(),
        role: UserRole.USER,
        isLive: true,
        firstName: randWord(),
        lastName: randWord(),
        fullName: `${randWord()} ${randWord()}`,
      };

      const created = await _createUser(payload);
      const result = await UserModel.getById(knex, created.id);

      expect(result).not.toBeNull();
      expect(result?.id).toBe(created.id);
      expect(result?.email).toBe(payload.email);
    });

    it("should return null when the user does not exist", async () => {
      const result = await UserModel.getById(knex, randomUserId());

      expect(result).toBeNull();
    });
  });

  describe("getByEmail", () => {
    it("should return a user by email", async () => {
      const payload = {
        email: randEmail(),
        password: randWord(),
        role: UserRole.USER,
        isLive: true,
        firstName: randWord(),
        lastName: randWord(),
        fullName: `${randWord()} ${randWord()}`,
      };

      const created = await _createUser(payload);
      const result = await UserModel.getByEmail(knex, payload.email);

      expect(result).not.toBeNull();
      expect(result?.id).toBe(created.id);
      expect(result?.email).toBe(payload.email);
    });

    it("should return null when the email does not exist", async () => {
      const result = await UserModel.getByEmail(knex, randEmail());

      expect(result).toBeNull();
    });
  });

  describe("updateById", () => {
    it("should update a user by id", async () => {
      const payload = {
        email: randEmail(),
        password: randWord(),
        role: UserRole.USER,
        isLive: true,
        firstName: randWord(),
        lastName: randWord(),
        fullName: `${randWord()} ${randWord()}`,
      };

      const created = await _createUser(payload);
      const newEmail = randEmail();
      const updated = await UserModel.updateById(knex, created.id, {
        email: newEmail,
      });

      expect(updated.id).toBe(created.id);
      expect(updated.email).toBe(newEmail);
    });
  });

  describe("getAllByIds", () => {
    it("should return all users for a list of ids", async () => {
      const first = await _createUser();
      const second = await _createUser();

      const result = await UserModel.getAllByIds(knex, [first.id, second.id]);

      expect(result).toHaveLength(2);
      expect(result.map((user) => user.id)).toEqual(expect.arrayContaining([first.id, second.id]));
    });
  });

  describe("getPaginatedUsers", () => {
    it("should return paginated users", async () => {
      const first = await _createUser({ firstName: "Alice", fullName: "Alice Test" });
      const second = await _createUser({ role: UserRole.ADMIN, firstName: "Bob", fullName: "Bob Test" });

      const queryParams = {
        pageSize: 10,
        pageNumber: 1,
        sortBy: GetPaginatedUsersSortBy.FIRST_NAME,
        sortOrder: "asc" as const,
      };
      const filters = {
        searchString: "",
        role: undefined,
        isLive: true,
        isDeleted: false,
        fromDateUnixTimestamp: undefined,
        toDateUnixTimestamp: undefined,
      };

      const users = await UserModel.getPaginatedUsers(knex, queryParams, filters);

      expect(users).toHaveLength(2);

      const result1 = users.find((u) => u.id === first.id);
      const result2 = users.find((u) => u.id === second.id);

      expect(result1).toStrictEqual(first);
      expect(result2).toStrictEqual(second);
    });
  });

  describe("getPaginatedUsers with filters", () => {
    it("should filter users by role", async () => {
      const alice = await _createUser({ role: UserRole.USER, firstName: "Alice", fullName: "Alice Test" });
      await _createUser({ role: UserRole.ADMIN, firstName: "Bob", fullName: "Bob Test" });

      const queryParams = {
        pageSize: 10,
        pageNumber: 1,
        sortBy: GetPaginatedUsersSortBy.FIRST_NAME,
        sortOrder: "asc" as const,
      };
      const filters = {
        searchString: "",
        role: UserRole.USER,
        isLive: true,
        isDeleted: false,
        fromDateUnixTimestamp: undefined,
        toDateUnixTimestamp: undefined,
      };

      const users = await UserModel.getPaginatedUsers(knex, queryParams, filters);

      expect(users).toHaveLength(1);
      expect(users[0]?.id).toBe(alice.id);
    });

    it("should filter users by first name using search string", async () => {
      const alice = await _createUser({ firstName: "Alice", fullName: "Alice Test" });
      await _createUser({ firstName: "Bob", fullName: "Bob Test" });

      const queryParams = {
        pageSize: 10,
        pageNumber: 1,
        sortBy: GetPaginatedUsersSortBy.FIRST_NAME,
        sortOrder: "asc" as const,
      };
      const filters = {
        searchString: "Alice",
        role: undefined,
        isLive: true,
        isDeleted: false,
        fromDateUnixTimestamp: undefined,
        toDateUnixTimestamp: undefined,
      };

      const users = await UserModel.getPaginatedUsers(knex, queryParams, filters);

      expect(users).toHaveLength(1);
      expect(users[0]?.id).toBe(alice.id);
    });

    it("should filter users by last name using search string", async () => {
      const alice = await _createUser({ lastName: "Wonderland", firstName: "Test", fullName: "Test Wonderland" });
      await _createUser({ lastName: "Smith", firstName: "Bob", fullName: "Bob Smith" });

      const queryParams = {
        pageSize: 10,
        pageNumber: 1,
        sortBy: GetPaginatedUsersSortBy.FIRST_NAME,
        sortOrder: "asc" as const,
      };
      const filters = {
        searchString: "Wonderland",
        role: undefined,
        isLive: true,
        isDeleted: false,
        fromDateUnixTimestamp: undefined,
        toDateUnixTimestamp: undefined,
      };

      const users = await UserModel.getPaginatedUsers(knex, queryParams, filters);

      expect(users).toHaveLength(1);
      expect(users[0]?.id).toBe(alice.id);
    });

    it("should filter users by email using search string", async () => {
      const alice = await _createUser({ email: "alice@example.com", firstName: "Alice", fullName: "Alice Example" });
      await _createUser({ email: "bob@example.com", firstName: "Bob", fullName: "Bob Example" });

      const queryParams = {
        pageSize: 10,
        pageNumber: 1,
        sortBy: GetPaginatedUsersSortBy.FIRST_NAME,
        sortOrder: "asc" as const,
      };
      const filters = {
        searchString: "alice@example.com",
        role: undefined,
        isLive: true,
        isDeleted: false,
        fromDateUnixTimestamp: undefined,
        toDateUnixTimestamp: undefined,
      };

      const users = await UserModel.getPaginatedUsers(knex, queryParams, filters);

      expect(users).toHaveLength(1);
      expect(users[0]?.id).toBe(alice.id);
    });

    it("should filter users by full name using search string", async () => {
      const alice = await _createUser({ fullName: "Alice Wonderland", firstName: "Alice", lastName: "Wonderland" });
      await _createUser({ fullName: "Bob Builder", firstName: "Bob", lastName: "Builder" });

      const queryParams = {
        pageSize: 10,
        pageNumber: 1,
        sortBy: GetPaginatedUsersSortBy.FIRST_NAME,
        sortOrder: "asc" as const,
      };
      const filters = {
        searchString: "Wonderland",
        role: undefined,
        isLive: true,
        isDeleted: false,
        fromDateUnixTimestamp: undefined,
        toDateUnixTimestamp: undefined,
      };

      const users = await UserModel.getPaginatedUsers(knex, queryParams, filters);

      expect(users).toHaveLength(1);
      expect(users[0]?.id).toBe(alice.id);
    });

    it("should filter users by isLive", async () => {
      const active = await _createUser({ isLive: true, firstName: "Alice", fullName: "Alice Test" });
      await _createUser({ isLive: false, firstName: "Bob", fullName: "Bob Test" });

      const queryParams = {
        pageSize: 10,
        pageNumber: 1,
        sortBy: GetPaginatedUsersSortBy.FIRST_NAME,
        sortOrder: "asc" as const,
      };
      const filters = {
        searchString: "",
        role: undefined,
        isLive: true,
        isDeleted: false,
        fromDateUnixTimestamp: undefined,
        toDateUnixTimestamp: undefined,
      };

      const users = await UserModel.getPaginatedUsers(knex, queryParams, filters);

      expect(users).toHaveLength(1);
      expect(users[0]?.id).toBe(active.id);
    });
  });

  describe("getPaginatedUsersTotal", () => {
    it("should return total matching filters", async () => {
      await _createUser({ role: UserRole.USER, firstName: "Alice", fullName: "Alice Test" });
      await _createUser({ role: UserRole.USER, firstName: "Aaron", fullName: "Aaron Test" });
      await _createUser({ role: UserRole.ADMIN, firstName: "Bob", fullName: "Bob Test" });

      const filters = {
        searchString: "",
        role: UserRole.USER,
        isLive: true,
        isDeleted: false,
        fromDateUnixTimestamp: undefined,
        toDateUnixTimestamp: undefined,
      };

      const total = await UserModel.getPaginatedUsersTotal(knex, filters);

      expect(total).toBe(2);
    });

    it("should return total matching role filters", async () => {
      await _createUser({ role: UserRole.USER, firstName: "Alice", fullName: "Alice Test" });
      await _createUser({ role: UserRole.USER, firstName: "Aaron", fullName: "Aaron Test" });
      await _createUser({ role: UserRole.ADMIN, firstName: "Bob", fullName: "Bob Test" });

      const filters = {
        searchString: "",
        role: UserRole.USER,
        isLive: true,
        isDeleted: false,
        fromDateUnixTimestamp: undefined,
        toDateUnixTimestamp: undefined,
      };

      const total = await UserModel.getPaginatedUsersTotal(knex, filters);

      expect(total).toBe(2);
    });

    it("should return total matching first name search filters", async () => {
      await _createUser({ firstName: "Alice", fullName: "Alice Test" });
      await _createUser({ firstName: "Bob", fullName: "Bob Test" });

      const filters = {
        searchString: "Alice",
        role: undefined,
        isLive: true,
        isDeleted: false,
        fromDateUnixTimestamp: undefined,
        toDateUnixTimestamp: undefined,
      };

      const total = await UserModel.getPaginatedUsersTotal(knex, filters);

      expect(total).toBe(1);
    });

    it("should return total matching last name search filters", async () => {
      await _createUser({ lastName: "Wonderland", firstName: "Test", fullName: "Test Wonderland" });
      await _createUser({ lastName: "Smith", firstName: "Bob", fullName: "Bob Smith" });

      const filters = {
        searchString: "Wonderland",
        role: undefined,
        isLive: true,
        isDeleted: false,
        fromDateUnixTimestamp: undefined,
        toDateUnixTimestamp: undefined,
      };

      const total = await UserModel.getPaginatedUsersTotal(knex, filters);

      expect(total).toBe(1);
    });

    it("should return total matching email search filters", async () => {
      await _createUser({ email: "alice@example.com", firstName: "Alice", fullName: "Alice Example" });
      await _createUser({ email: "bob@example.com", firstName: "Bob", fullName: "Bob Example" });

      const filters = {
        searchString: "alice@example.com",
        role: undefined,
        isLive: true,
        isDeleted: false,
        fromDateUnixTimestamp: undefined,
        toDateUnixTimestamp: undefined,
      };

      const total = await UserModel.getPaginatedUsersTotal(knex, filters);

      expect(total).toBe(1);
    });

    it("should return total matching full name search filters", async () => {
      await _createUser({ fullName: "Alice Wonderland", firstName: "Alice", lastName: "Wonderland" });
      await _createUser({ fullName: "Bob Builder", firstName: "Bob", lastName: "Builder" });

      const filters = {
        searchString: "Wonderland",
        role: undefined,
        isLive: true,
        isDeleted: false,
        fromDateUnixTimestamp: undefined,
        toDateUnixTimestamp: undefined,
      };

      const total = await UserModel.getPaginatedUsersTotal(knex, filters);

      expect(total).toBe(1);
    });

    it("should return total matching isLive filters", async () => {
      await _createUser({ isLive: true, firstName: "Alice", fullName: "Alice Test" });
      await _createUser({ isLive: false, firstName: "Bob", fullName: "Bob Test" });

      const filters = {
        searchString: "",
        role: undefined,
        isLive: true,
        isDeleted: false,
        fromDateUnixTimestamp: undefined,
        toDateUnixTimestamp: undefined,
      };

      const total = await UserModel.getPaginatedUsersTotal(knex, filters);

      expect(total).toBe(1);
    });
  });
});
