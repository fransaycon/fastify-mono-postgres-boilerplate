import type { Knex } from "knex";

const config: { [key: string]: Knex.Config } = {
  development: {
    client: "postgresql",
    connection: process.env.DATABASE_URL, // non-null assertion
    pool: {
      min: 2,
      max: 10,
    },
    migrations: {
      tableName: "knexMigrations",
      directory: "./migrations",
      extension: "ts",
    },
    seeds: {
      directory: "./seeds/development",
      extension: "ts",
    },
  },

  staging: {
    client: "postgresql",
    connection: process.env.DATABASE_URL,
    pool: {
      min: 2,
      max: 10,
    },
    migrations: {
      tableName: "knexMigrations",
      directory: "migrations",
      extension: "ts",
    },
    seeds: {
      directory: "./seeds/staging",
      extension: "ts",
    },
  },

  production: {
    client: "postgresql",
    connection: process.env.DATABASE_URL,
    pool: {
      min: 2,
      max: 10,
    },
    migrations: {
      tableName: "knexMigrations",
      directory: "./migrations",
      extension: "ts",
    },
    seeds: {
      directory: "./seeds/production",
      extension: "ts",
    },
  },
};

export default config;
