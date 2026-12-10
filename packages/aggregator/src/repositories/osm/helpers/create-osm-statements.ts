import type { SQLQueryBindings } from "bun:sqlite";
import { AtUriString } from "@atproto/lex";
import { getAtUriRecordCreatedAt } from "@bloknote/common";

import { db } from "../../../database/client";

const commonColumns = [
  "uri",
  "cid",
  "author",
  "osm_type",
  "osm_id",
  "created_at",
] as const;

type CommonOsmValues = {
  uri: string;
  cid: string;
  author: string;
  osm_type: string | null;
  osm_id: number | null;
  created_at: string | null;
};

type OsmStatementValues<C extends readonly string[]> = CommonOsmValues &
  Record<C[number], SQLQueryBindings>;

export function createOsmStatements<const C extends readonly string[]>(
  table: string,
  additionalColumns: C = [] as unknown as C,
) {
  const columns = [...commonColumns, ...additionalColumns];

  const placeholders = columns.map(() => "?").join(", ");

  const updates = columns
    .filter((column) => column !== "uri")
    .map((column) => `${column} = excluded.${column}`)
    .join(", ");

  const upsertStatement = db.prepare(`
    INSERT INTO ${table} (${columns.join(", ")})
    VALUES (${placeholders})
    ON CONFLICT(uri) DO UPDATE SET
      ${updates},
      indexed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  `);

  const selectedColumns = columns
    .filter((column) => column !== "osm_type" && column !== "osm_id")
    .join(", ");

  const list = db.prepare(`
    SELECT ${selectedColumns}
    FROM ${table}
    WHERE osm_type = ? AND osm_id = ?
  `);

  const remove = db.prepare(`DELETE FROM ${table} WHERE uri = ?`);

  function upsert(entry: OsmStatementValues<C>) {
    const values = columns.map(
      (column) =>
        (entry as unknown as Record<string, SQLQueryBindings>)[column],
    );

    upsertStatement.run(...values);
  }

  return { upsert, list, remove };
}

export function getCreatedAt(uri: AtUriString) {
  return getAtUriRecordCreatedAt(uri) ?? null;
}
