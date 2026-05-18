import type { Knex } from "knex";

declare global {
  var db: Knex;
}
