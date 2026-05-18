import type { FastifyRequest } from "fastify";
import type { Static } from "typebox";
import type {
  CreateUserBody,
  DeleteUserParams,
  EditUserBody,
  EditUserParams,
  GetUserParams,
  GetUsersQuery,
  UpdateUserPasswordBody,
  UpdateUserPasswordParams,
} from "../schema/user-schema";

export type CreateUserRequest = FastifyRequest<{
  Body: Static<typeof CreateUserBody>;
}>;

export type EditUserRequest = FastifyRequest<{
  Params: Static<typeof EditUserParams>;
  Body: Static<typeof EditUserBody>;
}>;

export type GetUserRequest = FastifyRequest<{
  Params: Static<typeof GetUserParams>;
}>;

export type GetPaginatedUsersRequest = FastifyRequest<{
  Querystring: Static<typeof GetUsersQuery>;
}>;

export type DeleteUserRequest = FastifyRequest<{
  Params: Static<typeof DeleteUserParams>;
}>;

export type UpdateUserPasswordRequest = FastifyRequest<{
  Params: Static<typeof UpdateUserPasswordParams>;
  Body: Static<typeof UpdateUserPasswordBody>;
}>;
