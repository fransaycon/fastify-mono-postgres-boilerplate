import type { FastifyRequest } from "fastify";
import type { Static } from "typebox";
import type { PaginationQuery } from "@/services/pagination/types";
import type { CreateUserBody } from "../schema/user-schema";
import type { User } from "./models";

export type CreateUserRequest = FastifyRequest<{
  Body: Static<typeof CreateUserBody>;
}>;

export type EditUserRequest = FastifyRequest<{
  Params: { id: User["id"] };
  Body: Pick<User, "email" | "password" | "firstName" | "lastName" | "role">;
}>;

export type GetUserRequest = FastifyRequest<{
  Params: { id: User["id"] };
}>;

export type GetPaginatedUserFilters = {
  searchString?: string;
  role?: User["role"];
  isLive?: boolean;
  isDeleted?: boolean;
  fromDateUnixTimestamp?: number;
  toDateUnixTimestamp?: number;
};

export enum GetPaginatedUsersSortBy {
  FIRST_NAME = "firstName",
  ROLE = "role",
}

export type GetPaginatedUsersRequest = FastifyRequest<{
  Querystring: PaginationQuery<GetPaginatedUsersSortBy> & GetPaginatedUserFilters;
}>;

export type DeleteUserRequest = FastifyRequest<{
  Params: { id: User["id"] };
}>;

export type UpdateUserPasswordRequest = FastifyRequest<{
  Params: { id: User["id"] };
  Body: { password: string };
}>;
