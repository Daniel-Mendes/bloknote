import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { db } from "./client";

export async function migrate() {
  db.run(`
  CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

  const migrationsDirectory = join(import.meta.dir, "migrations");

  const migrations = (await readdir(migrationsDirectory))
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const migration of migrations) {
    const applied = db
      .query("SELECT name FROM schema_migrations WHERE name = ?")
      .get(migration);

    if (applied) continue;

    const sql = await readFile(join(migrationsDirectory, migration), "utf8");

    const transaction = db.transaction(() => {
      db.exec(sql);

      db.query("INSERT INTO schema_migrations (name) VALUES (?)").run(
        migration,
      );
    });

    transaction();
    console.log(`Applied migration: ${migration}`);
  }
}

await migrate();
