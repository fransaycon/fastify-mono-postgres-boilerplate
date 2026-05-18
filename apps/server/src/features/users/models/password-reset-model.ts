import type { Knex } from "knex";
import type { PasswordReset, User } from "../types/models";

async function create(knex: Knex, data: Pick<PasswordReset, "token" | "userId" | "expiresAt">): Promise<PasswordReset> {
  const passwordReset = await knex("passwordResets").insert(data).returning("*");
  return passwordReset[0];
}

async function getOneByToken(knex: Knex, token: string): Promise<PasswordReset | null> {
  const passwordReset = await knex("passwordResets").where({ token }).first();
  return passwordReset || null;
}

async function updateById(
  knex: Knex,
  id: PasswordReset["id"],
  data: Partial<Omit<PasswordReset, "id" | "createdAt" | "updatedAt">>,
): Promise<PasswordReset> {
  const passwordReset = await knex("passwordResets")
    .where({ id })
    .update({
      ...data,
      updatedAt: knex.fn.now(),
    })
    .returning("*");
  return passwordReset[0];
}

async function getOneByTokenLock(trx: Knex.Transaction, token: string) {
  const passwordReset = await trx("passwordResets").where({ token }).first().forUpdate();
  return passwordReset || null;
}

async function getTotalValidResetsByUserId(knex: Knex, userId: User["id"]): Promise<number> {
  const query = await knex("passwordResets").where("expiresAt", ">", new Date()).where("userId", userId).count();

  return Number(query[0].count);
}

export default {
  create,
  getOneByToken,
  getOneByTokenLock,
  getTotalValidResetsByUserId,
  updateById,
};
