import { AtUriString } from "@atproto/lex";
import {
  BasicOsmType,
  getAtUriRecordCreatedAt,
  StarRecord as BookmarkRecord,
  SpaceRecordEntry,
} from "@bloknote/common";

import { db } from "../../database/client";

export type StoredBookmark = SpaceRecordEntry<BookmarkRecord>;

const upsertStatement = db.prepare(`
  INSERT OR REPLACE INTO bookmarks (
    uri,
    cid,
    author,
    osm_type,
    osm_id,
    created_at
  )
  VALUES (?, ?, ?, ?, ?, ?)

  ON CONFLICT(uri) DO UPDATE SET
  cid = excluded.cid,
  author = excluded.author,
  osm_type = excluded.osm_type,
  osm_id = excluded.osm_id,
  created_at = excluded.created_at,
  indexed_at = CURRENT_TIMESTAMP
`);

const removeStatement = db.prepare(`
  DELETE FROM bookmarks WHERE uri = ?
`);

const listStatement = db.prepare(`
  SELECT author, created_at
  FROM bookmarks
  WHERE osm_type = ? AND osm_id = ?`);

export function upsert(entry: StoredBookmark & { author: string }): void {
  const { uri, cid, author, value } = entry;

  upsertStatement.run(
    uri,
    cid,
    author,
    value.subject.type,
    value.subject.id,
    getAtUriRecordCreatedAt(uri) ?? null,
  );
}

export function remove(uri: AtUriString) {
  removeStatement.run(uri);
}

export function list(osm_type: BasicOsmType, osm_id: number) {
  const bookmarks = listStatement.all(osm_type, osm_id);

  if (bookmarks.length === 0) {
    return Response.json({
      data: {
        subject: { type: osm_type, id: osm_id },
        bookmarks: [],
      },
    });
  }

  return Response.json({
    data: {
      subject: { type: osm_type, id: osm_id },
      bookmarks,
    },
  });
}
