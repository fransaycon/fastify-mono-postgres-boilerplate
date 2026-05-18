import * as bcrypt from "bcrypt";
import type { FastifyReply, FastifyRequest } from "fastify";
import PaginationService from "@/services/pagination/pagination-service";
import { UserEmailAlreadyExists, UserNotFound } from "../errors/auth-errors";
import UserModel from "../models/user-model";
import type {
  CreateUserRequest,
  DeleteUserRequest,
  EditUserRequest,
  GetPaginatedUsersRequest,
  GetUserRequest,
  UpdateUserPasswordRequest,
} from "../types/users";

async function getSelf(request: FastifyRequest, reply: FastifyReply) {
  const user = await UserModel.getById(request.server.knex, request.user.id);

  return reply.send(user);
}

async function createUser(request: CreateUserRequest, reply: FastifyReply) {
  const existingUser = await UserModel.getByEmail(request.server.knex, request.body.email);

  if (existingUser) {
    throw new UserEmailAlreadyExists();
  }

  const hashedPassword = await bcrypt.hash(request.body.password, 10);

  await UserModel.create(request.server.knex, {
    ...request.body,
    fullName: `${request.body.firstName} ${request.body.lastName}`,
    password: hashedPassword,
    isLive: true,
    role: request.body.role || "user",
  });

  return reply.status(201).send({
    success: true,
  });
}

async function updateUser(request: EditUserRequest, reply: FastifyReply) {
  const user = await UserModel.getById(request.server.knex, request.params.id);

  if (!user) {
    throw new UserNotFound();
  }

  const existingUser = await UserModel.getByEmail(request.server.knex, request.body.email);

  if (existingUser && existingUser.id !== request.params.id) {
    throw new UserEmailAlreadyExists();
  }

  await UserModel.updateById(request.server.knex, request.params.id, {
    ...request.body,
    fullName: `${request.body.firstName} ${request.body.lastName}`,
  });

  return reply.send({ success: true });
}

async function getUser(request: GetUserRequest, reply: FastifyReply) {
  const user = await UserModel.getById(request.server.knex, request.params.id);

  if (!user) {
    throw new UserNotFound();
  }

  return reply.send(user);
}

async function getPaginatedUsers(request: GetPaginatedUsersRequest, reply: FastifyReply) {
  const filters = {
    searchString: request.query.searchString,
    role: request.query.role,
    fromDateUnixTimestamp: request.query.fromDateUnixTimestamp,
    toDateUnixTimestamp: request.query.toDateUnixTimestamp,
    isLive: request.query.isLive,
    isDeleted: request.query.isDeleted,
  };

  const users = await UserModel.getPaginatedUsers(
    request.server.knex,
    {
      pageNumber: request.query.pageNumber,
      pageSize: request.query.pageSize,
      sortBy: request.query.sortBy,
      sortOrder: request.query.sortOrder,
    },
    filters,
  );

  const total = await UserModel.getPaginatedUsersTotal(request.server.knex, filters);

  return reply.send(
    PaginationService.generatePaginatedResult(users, total, request.query.pageSize, request.query.pageNumber),
  );
}

async function deleteUser(request: DeleteUserRequest, reply: FastifyReply) {
  const user = await UserModel.getById(request.server.knex, request.params.id);

  if (!user) {
    throw new UserNotFound();
  }

  await UserModel.updateById(request.server.knex, request.params.id, { isLive: false, deletedAt: new Date() });

  return reply.status(204).send({
    success: true,
  });
}

async function updateUserPassword(request: UpdateUserPasswordRequest, reply: FastifyReply) {
  const user = await UserModel.getById(request.server.knex, request.params.id);

  if (!user) {
    throw new UserNotFound();
  }

  const hashedPassword = await bcrypt.hash(request.body.password, 10);

  await UserModel.updateById(request.server.knex, request.params.id, {
    password: hashedPassword,
  });

  return reply.send({ success: true });
}

const UserController = {
  createUser,
  deleteUser,
  getPaginatedUsers,
  getSelf,
  getUser,
  updateUser,
  updateUserPassword,
};

export default UserController;
