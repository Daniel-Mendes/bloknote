import { AtUriString } from "@atproto/lex";
import { BasicOsmType, TickRecord, SpaceRecordEntry } from "@bloknote/common";
import z from "zod";

import {
  createOsmStatements,
  getCreatedAt,
} from "./helpers/create-osm-statements";
import { db } from "../../database/client";
import { selectTicksSchema } from "../../database/schema";

export type StoredTick = SpaceRecordEntry<TickRecord>;
export type Tick = z.infer<typeof selectTicksSchema>;

type TickRow = Omit<Tick, "ascent_info" | "location_hint"> & {
  ascent_info: string | null;
  location_hint: string | null;
};

const additionalColumns = [
  "outcome",
  "send_style",
  "attempt_style",
  "hangs",
  "ascent_info",
  "comment",
  "name",
  "grade",
  "location_hint",
  "climbed_at",
] as const;

const {
  upsert: upsertStatement,
  list: listStatement,
  remove: removeStatement,
} = createOsmStatements("ticks", additionalColumns);

export function upsert(entry: StoredTick & { author: string }): void {
  const { uri, cid, author, value } = entry;

  upsertStatement({
    uri,
    cid,
    author,
    osm_type: value.subject?.type ?? null,
    osm_id: value.subject?.id ?? null,
    created_at: getCreatedAt(uri as AtUriString),

    outcome: value.outcome ?? null,
    send_style: value.sendStyle ?? null,
    attempt_style: value.attemptStyle ?? null,
    hangs: value.hangs ?? null,
    ascent_info:
      value.ascentInfo == null ? null : JSON.stringify(value.ascentInfo),
    comment: value.comment ?? null,
    name: value.name ?? null,
    grade: value.grade ?? null,
    location_hint:
      value.locationHint == null ? null : JSON.stringify(value.locationHint),
    climbed_at: value.climbedAt ?? null,
  });
}

export function remove(uri: AtUriString) {
  removeStatement.run(uri);
}

export function list(osm_type: BasicOsmType, osm_id: number) {
  const rows = listStatement.all(osm_type, osm_id) as TickRow[];

  return rows.map(({ ascent_info, location_hint, ...tick }) => ({
    ...tick,
    ascent_info: ascent_info ? JSON.parse(ascent_info) : null,
    location_hint: location_hint ? JSON.parse(location_hint) : null,
  }));
}

/** At most 500 subjects per batch: one crag holds a few hundred routes at the very most */
const MAX_BATCH_SUBJECTS = 500;

/** Ticks of several OSM subjects at once (issue #574): the activity tab of an area aggregates
 * the ticks of its member routes with a single request instead of one per route. */
export function listBySubjects(subjects: { osm_type: BasicOsmType; osm_id: number }[]): Tick[] {
  if (subjects.length === 0) return [];
  const usable = subjects.slice(0, MAX_BATCH_SUBJECTS);
  const where = usable.map(() => "(osm_type = ? AND osm_id = ?)").join(" OR ");
  const values = usable.flatMap(({ osm_type, osm_id }) => [osm_type, osm_id]);
  const selectedColumns = ["uri", "cid", "author", "created_at", ...additionalColumns].join(", ");
  const rows = db
    .prepare(`SELECT ${selectedColumns} FROM ticks WHERE ${where}`)
    .all(...values) as TickRow[];
  return rows.map(({ ascent_info, location_hint, ...tick }) => ({
    ...tick,
    ascent_info: ascent_info ? JSON.parse(ascent_info) : null,
    location_hint: location_hint ? JSON.parse(location_hint) : null,
  }));
}
