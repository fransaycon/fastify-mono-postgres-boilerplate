import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  return knex.schema
    .createTable("users", (table) => {
      table.uuid("id").primary().defaultTo(knex.fn.uuid());
      table.timestamp("createdAt").defaultTo(knex.fn.now()).notNullable();
      table.timestamp("updatedAt").defaultTo(knex.fn.now()).notNullable();
      table.timestamp("deletedAt").nullable();
      table.timestamp("lastRefreshedAt").nullable();

      table.string("email", 100).notNullable().unique();
      table.string("password", 100).notNullable();
      table.string("firstName", 50).notNullable();
      table.string("lastName", 50).notNullable();
      table.string("fullName", 101).notNullable();

      table.boolean("isLive").defaultTo(true).notNullable();
      table.enum("role", ["admin", "user"]).defaultTo("user").notNullable();
    })
    .createTable("passwordResets", (table) => {
      table.uuid("id").primary().defaultTo(knex.fn.uuid());
      table.timestamp("createdAt").defaultTo(knex.fn.now()).notNullable();
      table.timestamp("updatedAt").defaultTo(knex.fn.now()).notNullable();

      table.uuid("userId").notNullable();
      table.foreign("userId").references("users.id");
      table.index("userId");

      table.string("token", 100).notNullable().unique();
      table.timestamp("expiresAt").notNullable();
      table.timestamp("claimedAt").nullable();
    });
}

export function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable("passwordResets").dropTable("users");
}
