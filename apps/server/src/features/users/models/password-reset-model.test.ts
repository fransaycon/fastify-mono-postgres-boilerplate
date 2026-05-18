import { randEmail, randUuid, randWord, seed } from "@ngneat/falso";
import { addMinutes } from "date-fns";
import type { Knex } from "knex";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UUID } from "@/common/types";
import { UserRole } from "../types/models";
import PasswordResetModel from "./password-reset-model";

seed("password-reset-model-test");

describe("PasswordResetModel", () => {
  let knex: Knex;
  let testUserId: UUID<"UserId">;
  const fixedDate = new Date("2026-01-01T00:00:00.000Z");

  beforeEach(async () => {
    vi.useFakeTimers({ now: fixedDate });
    knex = global.db;

    const [user] = await knex("users")
      .insert({
        email: randEmail(),
        password: randWord(),
        firstName: randWord(),
        lastName: randWord(),
        fullName: `${randWord()} ${randWord()}`,
        role: UserRole.USER,
        isLive: true,
      })
      .returning("*");

    testUserId = user.id;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("create", () => {
    it("should create a new password reset record", async () => {
      const token = randUuid();
      const expiresAt = addMinutes(fixedDate, 30);

      const result = await PasswordResetModel.create(knex, {
        userId: testUserId,
        token,
        expiresAt,
      });

      expect(result).toMatchObject({
        userId: testUserId,
        token,
        expiresAt,
      });
      expect(result.id).toBeDefined();
    });
  });

  describe("getOneByToken", () => {
    it("should return the password reset record for a token", async () => {
      const token = randUuid();
      await PasswordResetModel.create(knex, {
        userId: testUserId,
        token,
        expiresAt: addMinutes(fixedDate, 20),
      });

      const result = await PasswordResetModel.getOneByToken(knex, token);

      expect(result).not.toBeNull();
      expect(result?.token).toBe(token);
      expect(result?.userId).toBe(testUserId);
    });

    it("should return null when the token does not exist", async () => {
      const result = await PasswordResetModel.getOneByToken(knex, randUuid());

      expect(result).toBeNull();
    });
  });

  describe("getOneByTokenLock", () => {
    it("should return the password reset record with a working lock", async () => {
      const token = randUuid();
      const created = await PasswordResetModel.create(knex, {
        userId: testUserId,
        token,
        expiresAt: addMinutes(fixedDate, 20),
      });
      const trx = await knex.transaction();
      const result = await PasswordResetModel.getOneByTokenLock(trx, token);

      expect(result).not.toBeNull();
      expect(result?.id).toBe(created.id);
      expect(result?.token).toBe(token);

      const anotherTrx = await knex.transaction();
      const lockedResult = await PasswordResetModel.getOneByTokenLock(anotherTrx, token);
      expect(lockedResult).toBeNull();

      await trx.rollback();
      await anotherTrx.rollback();
    });
  });

  describe("updateById", () => {
    it("should update the claimedAt value on the password reset record", async () => {
      const token = randUuid();
      const created = await PasswordResetModel.create(knex, {
        userId: testUserId,
        token,
        expiresAt: addMinutes(fixedDate, 20),
      });

      const updated = await PasswordResetModel.updateById(knex, created.id, {
        claimedAt: fixedDate,
      });

      expect(updated.id).toBe(created.id);
      expect(updated.claimedAt).toEqual(fixedDate);
    });
  });

  describe("getTotalValidResetsByUserId", () => {
    it("should return the count of valid resets for a user", async () => {
      const tokenA = randUuid();
      const tokenB = randUuid();
      const tokenC = randUuid();

      await PasswordResetModel.create(knex, {
        userId: testUserId,
        token: tokenA,
        expiresAt: addMinutes(fixedDate, 20),
      });
      await PasswordResetModel.create(knex, {
        userId: testUserId,
        token: tokenB,
        expiresAt: addMinutes(fixedDate, -20),
      });
      const [anotherUser] = await knex("users")
        .insert({
          email: randEmail(),
          password: randWord(),
          firstName: randWord(),
          lastName: randWord(),
          fullName: `${randWord()} ${randWord()}`,
          role: UserRole.USER,
          isLive: true,
        })
        .returning("*");

      await PasswordResetModel.create(knex, {
        userId: anotherUser.id,
        token: tokenC,
        expiresAt: addMinutes(fixedDate, 20),
      });

      const result = await PasswordResetModel.getTotalValidResetsByUserId(knex, testUserId);

      expect(result).toBe(1);
    });
  });
});
