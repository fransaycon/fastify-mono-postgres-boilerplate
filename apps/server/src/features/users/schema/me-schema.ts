import { Type } from "typebox";

export const GetSelfResponse = Type.Object({
  firstName: Type.String(),
  lastName: Type.String(),
  fullName: Type.String(),
  role: Type.String(),
  lastRefreshedAt: Type.String(),
});
