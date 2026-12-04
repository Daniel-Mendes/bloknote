import type { CursorStore } from "@bsky/jetstream";

import { db } from "./client";

export function createSqliteCursorStore(name = "default"): CursorStore {
  const select = db.query(
    `SELECT seq
     FROM jetstream_cursors
     WHERE name = ?`,
  );

  const upsert = db.query(
    `INSERT INTO jetstream_cursors (name, seq)
     VALUES (?, ?)
     ON CONFLICT(name) DO UPDATE SET
       seq = excluded.seq,
       updated_at = CURRENT_TIMESTAMP`,
  );

  return {
    async load() {
      const row = select.get(name) as { seq: number } | null;

      return row?.seq;
    },

    async save(seq) {
      upsert.run(name, seq);
    },
  };
}
