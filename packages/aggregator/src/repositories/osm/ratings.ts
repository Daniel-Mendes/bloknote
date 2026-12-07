import { AtUriString } from "@atproto/lex";
import {
  BasicOsmType,
  getAtUriRecordCreatedAt,
  RatingRecord,
  SpaceRecordEntry,
} from "@bloknote/common";

import { db } from "../../database/client";

export type StoredRating = SpaceRecordEntry<RatingRecord>;

const upsertStatement = db.prepare(`
  INSERT OR REPLACE INTO ratings (
    uri,
    cid,
    author,
    osm_type,
    osm_id,
    rating,
    created_at
  )
  VALUES (?, ?, ?, ?, ?, ?, ?)

  ON CONFLICT(uri) DO UPDATE SET
    cid = excluded.cid,
    author = excluded.author,
    osm_type = excluded.osm_type,
    osm_id = excluded.osm_id,
    rating = excluded.rating,
    created_at = excluded.created_at,
    indexed_at = CURRENT_TIMESTAMP
`);

const removeStatement = db.prepare(`
  DELETE FROM ratings WHERE uri = ?
`);

const getEffectiveRatingsStatement = db.prepare(`
  WITH ranked_ratings AS (
    SELECT
      uri,
      cid,
      author,
      rating,
      created_at,
      ROW_NUMBER() OVER (
        PARTITION BY author
        ORDER BY created_at DESC, uri DESC
      ) AS position
    FROM ratings
    WHERE osm_type = ? AND osm_id = ?
  )
  SELECT uri, cid, author, rating, created_at as createdAt
  FROM ranked_ratings
  WHERE position = 1
  ORDER BY created_at DESC, uri DESC
`);

export function upsert(entry: StoredRating & { author: string }): void {
  const { uri, cid, author, value } = entry;

  upsertStatement.run(
    uri,
    cid,
    author,
    value.subject.type,
    value.subject.id,
    value.rating,
    getAtUriRecordCreatedAt(uri) ?? null,
  );
}

export function remove(uri: AtUriString): void {
  removeStatement.run(uri);
}

export function list(osm_type: BasicOsmType, osm_id: number): Response {
  const ratings = getEffectiveRatingsStatement.all(osm_type, osm_id);

  return Response.json({
    data: {
      subject: { type: osm_type, id: osm_id },
      ratings,
    },
  });
}
