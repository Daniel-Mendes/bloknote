import { AtUriString } from "@atproto/lex";
import {
  BasicOsmType,
  getAtUriRecordCreatedAt,
  MAX_RATING,
  normalizedRatingToStars,
  RatingRecord,
  SpaceRecordEntry,
} from "@bloknote/common";

import { db } from "../database/client";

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

const getByUriStatement = db.prepare(`
  SELECT * FROM ratings WHERE uri = ?
`);

const getByOsmIdentifierStatement = db.prepare(`
  SELECT rating, author
  FROM ratings
  WHERE osm_type = ? AND osm_id = ?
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

export function getByUri(uri: AtUriString) {}

export function getByOsmIdentifier(osm_type: BasicOsmType, osm_id: number) {
  const rows = getByOsmIdentifierStatement.all(osm_type, osm_id) as {
    rating: number;
    author: string;
  }[];

  if (rows.length === 0) {
    return Response.json(
      {
        error: "Rating not found",
      },
      { status: 404 },
    );
  }

  const ratings = rows.map(({ rating, author }) => ({
    value: normalizedRatingToStars(rating),
    author,
  }));
  const average =
    Math.round(
      (rows.reduce((total, row) => total + row.rating, 0) /
        rows.length /
        MAX_RATING) *
        5 *
        100,
    ) / 100;

  return Response.json({
    osm: { type: osm_type, id: osm_id },
    rating: { average, count: rows.length },
    ratings,
  });
}

export function getStats() {}
