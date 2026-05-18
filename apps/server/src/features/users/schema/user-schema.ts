import { Type } from "typebox";
import type { UUID } from "@/common/types";
import PaginationService from "@/services/pagination/pagination-service";
import { UserRole } from "../types/models";

const UserRoleSchema = Type.Union([Type.Literal(UserRole.ADMIN), Type.Literal(UserRole.USER)]);

export const CreateUserBody = Type.Object({
  email: Type.String({ format: "email", transform: ["trim", "toLowerCase"] }),
  password: Type.String({ transform: ["trim"] }),
  firstName: Type.String({ transform: ["trim"] }),
  lastName: Type.String({ transform: ["trim"] }),
  role: Type.Optional(UserRoleSchema),
});

export const GetUserParams = Type.Object({
  id: Type.Unsafe<UUID<"UserId">>({
    type: "string",
    format: "uuid",
  }),
});

export const GetUserResponse = Type.Object({
  id: { type: "string" },
  createdAt: { type: "string" },
  email: { type: "string" },
  firstName: { type: "string" },
  fullName: { type: "string" },
  isLive: { type: "boolean" },
  lastName: { type: "string" },
  lastRefreshedAt: { type: "string" },
  role: { type: "string" },
});

export const GetUsersFilters = Type.Object({
  searchString: Type.Optional(Type.String({ transform: ["trim"] })),
  role: Type.Optional(UserRoleSchema),
  isLive: Type.Optional(Type.Boolean()),
  isDeleted: Type.Optional(Type.Boolean()),
  fromDateUnixTimestamp: Type.Optional(Type.Number()),
  toDateUnixTimestamp: Type.Optional(Type.Number()),
});

export const GetUsersSortBy = Type.Union([Type.Literal("firstName"), Type.Literal("role")]);

export const GetUsersQuery = PaginationService.createPaginationQuery(GetUsersFilters, GetUsersSortBy);

export const GetUsersResponse = PaginationService.createPaginationResponse(GetUserResponse);

export const EditUserBody = Type.Object({
  email: Type.String({ format: "email", transform: ["trim", "toLowerCase"] }),
  firstName: Type.String({ transform: ["trim"] }),
  lastName: Type.String({ transform: ["trim"] }),
  isLive: Type.Boolean(),
  role: UserRoleSchema,
});

export const EditUserParams = Type.Object({
  id: Type.Unsafe<UUID<"UserId">>({
    type: "string",
    format: "uuid",
  }),
});

export const DeleteUserParams = Type.Object({
  id: Type.Unsafe<UUID<"UserId">>({
    type: "string",
    format: "uuid",
  }),
});

export const UpdateUserPasswordParams = Type.Object({
  id: Type.Unsafe<UUID<"UserId">>({
    type: "string",
    format: "uuid",
  }),
});

export const UpdateUserPasswordBody = Type.Object({
  password: Type.String({ transform: ["trim"] }),
});
