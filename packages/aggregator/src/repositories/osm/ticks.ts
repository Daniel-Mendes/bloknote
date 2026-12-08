import { AtUriString } from "@atproto/lex";
import {
  BasicOsmType,
  getAtUriRecordCreatedAt,
  TickRecord,
  SpaceRecordEntry,
} from "@bloknote/common";

import { db } from "../../database/client";

export type StoredTick = SpaceRecordEntry<TickRecord>;

const upsertStatement = db.prepare(`
  INSERT OR REPLACE INTO ticks (
    uri,
    cid,
    author,
    osm_type,
    osm_id,
    outcome,
    send_style,
    attempt_style,
    hangs,
    ascent_info,
    comment,
    name,
    grade,
    location_hint,
    climbed_at,
    created_at
  )
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

  ON CONFLICT(uri) DO UPDATE SET
  cid = excluded.cid,
  author = excluded.author,
  osm_type = excluded.osm_type,
  osm_id = excluded.osm_id,
  outcome = excluded.outcome,
  send_style = excluded.send_style,
  attempt_style = excluded.attempt_style,
  hangs = excluded.hangs,
  ascent_info = excluded.ascent_info,
  comment = excluded.comment,
  name = excluded.name,
  grade = excluded.grade,
  location_hint = excluded.location_hint,
  climbed_at = excluded.climbed_at,
  created_at = excluded.created_at,
  indexed_at = CURRENT_TIMESTAMP
`);

const removeStatement = db.prepare(`
  DELETE FROM ticks WHERE uri = ?
`);

const listStatement = db.prepare(`
  SELECT
    author,
    outcome,
    send_style AS sendStyle,
    attempt_style AS attemptStyle,
    hangs,
    ascent_info AS ascentInfo,
    comment,
    name,
    grade,
    location_hint AS locationHint,
    climbed_at AS climbedAt,
    created_at AS createdAt
  FROM ticks
  WHERE osm_type = ? AND osm_id = ?`);

export function upsert(entry: StoredTick & { author: string }): void {
  const { uri, cid, author, value } = entry;

  upsertStatement.run(
    uri,
    cid,
    author,
    value.subject?.type ?? null,
    value.subject?.id ?? null,
    value.outcome ?? null,
    value.sendStyle ?? null,
    value.attemptStyle ?? null,
    value.hangs ?? null,
    value.ascentInfo ? JSON.stringify(value.ascentInfo) : null,
    value.comment ?? null,
    value.name ?? null,
    value.grade ?? null,
    value.locationHint ? JSON.stringify(value.locationHint) : null,
    value.climbedAt ?? null,
    getAtUriRecordCreatedAt(uri) ?? null,
  );
}

export function remove(uri: AtUriString) {
  removeStatement.run(uri);
}

export function list(osm_type: BasicOsmType, osm_id: number) {
  const rows = listStatement.all(osm_type, osm_id) as Array<
    Record<string, unknown> & { ascentInfo: string | null; locationHint: string | null }
  >;

  const ticks = rows.map(({ ascentInfo, locationHint, ...tick }) => ({
    ...Object.fromEntries(
      Object.entries(tick).filter(([, value]) => value !== null),
    ),
    ...(ascentInfo && { ascentInfo: JSON.parse(ascentInfo) }),
    ...(locationHint && { locationHint: JSON.parse(locationHint) }),
  }));

  return Response.json({
    data: {
      subject: { type: osm_type, id: osm_id },
      ticks,
    },
  });
}
