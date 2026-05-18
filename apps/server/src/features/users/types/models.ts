import type { UUID } from "@/common/types";

export const UserRole = {
  ADMIN: "admin",
  USER: "user",
} as const;

export interface User {
  id: UUID<"UserId">;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  email: string;
  password: string;
  role: (typeof UserRole)[keyof typeof UserRole];
  isLive: boolean;
  firstName: string;
  lastName: string;
  fullName: string;
  lastRefreshedAt: Date | null;
}

export interface PasswordReset {
  id: UUID<"PasswordResetId">;
  createdAt: Date;
  updatedAt: Date;
  userId: User["id"];
  token: string;
  expiresAt: Date;
  claimedAt: Date | null;
}
