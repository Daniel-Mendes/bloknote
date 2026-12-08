import { Database } from "bun:sqlite";
import { join } from "node:path";

export const db = new Database(join(import.meta.dir, "db.sqlite"), {
  create: true,
});

db.run(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;
`);
