import bcrypt from "bcrypt";
import type { Knex } from "knex";

export async function seed(knex: Knex): Promise<void> {
  const hashedPassword = await bcrypt.hash("password", 10);

  await knex("users").insert([
    {
      email: "admin@admin.com",
      password: hashedPassword,
      role: "admin",
      firstName: "Admin",
      lastName: "User",
      fullName: "Admin User",
      isLive: true,
    },
    {
      email: "user@user.com",
      password: hashedPassword,
      role: "user",
      firstName: "User",
      lastName: "User",
      fullName: "User User",
      isLive: true,
    },
  ]);
}
