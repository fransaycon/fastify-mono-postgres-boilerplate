import knex from "knex";
import { afterAll, afterEach, beforeAll, beforeEach } from "vitest";
import knexConfig from "../knexfile";

const isModelTest = () => {
  const testPath = expect.getState().testPath ?? "";
  return testPath.includes("/models/");
};

beforeAll(async () => {
  if (!isModelTest()) {
    return;
  }

  if (!global.db) {
    global.db = knex({
      client: "pg",
      connection: process.env.TEST_DATABASE_URL,
    });

    await global.db.migrate.latest(knexConfig);
  }
});

beforeEach(async () => {
  if (!global.db) {
    return;
  }

  await global.db.raw("BEGIN");
});

afterEach(async () => {
  if (!global.db) {
    return;
  }

  await global.db.raw("ROLLBACK");
});

afterAll(async () => {
  if (!global.db) {
    return;
  }

  await global.db.destroy();
});
