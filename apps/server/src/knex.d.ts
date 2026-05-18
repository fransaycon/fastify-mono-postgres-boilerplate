import type { PasswordReset, User } from "@/features/users/types/models";

declare module "knex/types/tables" {
  interface Tables {
    passwordResets: PasswordReset;
    users: User;
  }
}
