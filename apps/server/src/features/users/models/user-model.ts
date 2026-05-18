import type { Knex } from "knex";
import type { PaginationQuery } from "@/services/pagination/types";
import type { User } from "../types/models";
import { type GetPaginatedUserFilters, GetPaginatedUsersSortBy } from "../types/users";

async function create(
  knex: Knex,
  data: Omit<User, "id" | "createdAt" | "updatedAt" | "deletedAt" | "lastRefreshedAt">,
): Promise<User> {
  const user = await knex("users").insert(data).returning("*");
  return user[0];
}

async function getById(knex: Knex, id: User["id"]): Promise<User | null> {
  const user = await knex("users").where({ id }).whereNull("deletedAt").first();
  return user || null;
}

async function getByEmail(knex: Knex, email: string): Promise<User | null> {
  const user = await knex("users").where({ email }).whereNull("deletedAt").first();
  return user || null;
}

async function updateById(
  knex: Knex,
  id: User["id"],
  data: Partial<Omit<User, "id" | "createdAt" | "updatedAt">>,
): Promise<User> {
  const user = await knex("users")
    .where({ id })
    .update({
      ...data,
      updatedAt: knex.fn.now(),
    })
    .returning("*");
  return user[0];
}

async function _modifyPaginationFilters(qb: Knex.QueryBuilder, filters: GetPaginatedUserFilters) {
  if (filters.searchString) {
    qb.where((subQb) => {
      subQb
        .where("u.firstName", "ilike", `%${filters.searchString}%`)
        .orWhere("u.lastName", "ilike", `%${filters.searchString}%`)
        .orWhere("u.email", "ilike", `%${filters.searchString}%`)
        .orWhere("u.fullName", "ilike", `%${filters.searchString}%`);
    });
  }

  if (filters.role) {
    qb.where("u.role", filters.role);
  }

  if (filters.fromDateUnixTimestamp) {
    qb.where("u.createdAt", ">=", new Date(filters.fromDateUnixTimestamp));
  }

  if (filters.toDateUnixTimestamp) {
    qb.where("u.createdAt", "<=", new Date(filters.toDateUnixTimestamp));
  }

  if (typeof filters.isLive === "boolean") {
    qb.where("u.isLive", filters.isLive);
  }

  if (typeof filters.isDeleted === "boolean") {
    if (filters.isDeleted) {
      qb.whereNotNull("u.deletedAt");
    } else {
      qb.whereNull("u.deletedAt");
    }
  }
}

async function getPaginatedUsers(
  knex: Knex,
  params: PaginationQuery<GetPaginatedUsersSortBy>,
  filters: GetPaginatedUserFilters,
): Promise<User[]> {
  const users = await knex("users as u")
    .select("*")
    .modify((qb) => {
      _modifyPaginationFilters(qb, filters);

      if (params.sortBy === GetPaginatedUsersSortBy.FIRST_NAME) {
        qb.orderBy("u.firstName", params.sortOrder);
      }

      if (params.sortBy === GetPaginatedUsersSortBy.ROLE) {
        qb.orderBy("u.role", params.sortOrder);
      }

      qb.limit(params.pageSize).offset((params.pageNumber - 1) * params.pageSize);
    });

  return users;
}

async function getPaginatedUsersTotal(knex: Knex, filters: GetPaginatedUserFilters): Promise<number> {
  const query = await knex("users as u")
    .count()
    .modify((qb) => {
      _modifyPaginationFilters(qb, filters);
    });

  return Number(query[0].count);
}

async function getAllByIds(knex: Knex, ids: User["id"][]): Promise<User[]> {
  const users = await knex("users").whereIn("id", ids).whereNull("deletedAt");
  return users || [];
}

const UserModel = {
  create,
  getAllByIds,
  getByEmail,
  getById,
  getPaginatedUsers,
  getPaginatedUsersTotal,
  updateById,
};

export default UserModel;
