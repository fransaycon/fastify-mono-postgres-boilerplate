import { Type } from "typebox";
import { UserRole } from "../types/models";

export const CreateUserBody = Type.Object({
  email: Type.String({ format: "email", transform: ["trim", "toLowerCase"] }),
  password: Type.String({ transform: ["trim"] }),
  firstName: Type.String({ transform: ["trim"] }),
  lastName: Type.String({ transform: ["trim"] }),
  role: Type.Optional(Type.Union([Type.Literal(UserRole.ADMIN), Type.Literal(UserRole.USER)])),
});

const userSchema = {
  id: { type: "string" },
  createdAt: { type: "string" },
  email: { type: "string" },
  firstName: { type: "string" },
  fullName: { type: "string" },
  isLive: { type: "boolean" },
  lastName: { type: "string" },
  lastRefreshedAt: { type: "string" },
  role: { type: "string" },
};

export default userSchema;
