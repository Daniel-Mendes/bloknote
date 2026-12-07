import { AtUriString } from "@atproto/lex";
import {
  BasicOsmType,
  getAtUriRecordCreatedAt,
  CommentRecord,
  SpaceRecordEntry,
} from "@bloknote/common";

import { db } from "../../database/client";

export type StoredComment = SpaceRecordEntry<CommentRecord>;

const upsertStatement = db.prepare(`
  INSERT OR REPLACE INTO comments (
    uri,
    cid,
    author,
    osm_type,
    osm_id,
    text,
    created_at
  )
  VALUES (?, ?, ?, ?, ?, ?, ?)

  ON CONFLICT(uri) DO UPDATE SET
  cid = excluded.cid,
  author = excluded.author,
  osm_type = excluded.osm_type,
  osm_id = excluded.osm_id,
  text = excluded.text,
  created_at = excluded.created_at,
  indexed_at = CURRENT_TIMESTAMP
`);

const removeStatement = db.prepare(`
  DELETE FROM comments WHERE uri = ?
`);

const listStatement = db.prepare(`
  SELECT text, author, created_at
  FROM comments
  WHERE osm_type = ? AND osm_id = ?`);

export function upsert(entry: StoredComment & { author: string }): void {
  const { uri, cid, author, value } = entry;

  upsertStatement.run(
    uri,
    cid,
    author,
    value.subject.type,
    value.subject.id,
    value.text,
    getAtUriRecordCreatedAt(uri) ?? null,
  );
}

export function remove(uri: AtUriString) {
  removeStatement.run(uri);
}

export function list(osm_type: BasicOsmType, osm_id: number) {
  const comments = listStatement.all(osm_type, osm_id);

  if (comments.length === 0) {
    return Response.json({
      data: {
        subject: { type: osm_type, id: osm_id },
        comments: [],
      },
    });
  }

  return Response.json({
    data: {
      subject: { type: osm_type, id: osm_id },
      comments,
    },
  });
}
