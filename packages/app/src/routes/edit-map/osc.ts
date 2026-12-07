import type { OsmFeature } from "osm-api";

/** One element of an OSM change file (.osc): a full new version (create/modify) or a deletion marker */
export interface OscElement {
  type: "node" | "way" | "relation";
  id: number;
  version: number;
  timestamp?: string;
  changeset?: number;
  uid?: number;
  user?: string;
  lat?: number;
  lon?: number;
  tags?: Record<string, string>;
  nodes?: number[];
  members?: { type: string; ref: number; role: string }[];
}

export interface OscChanges {
  create: OscElement[];
  modify: OscElement[];
  remove: OscElement[];
}

const ENTITIES: Record<string, string> = { quot: '"', apos: "'", lt: "<", gt: ">", amp: "&" };
const decode = (value: string) => value.replace(/&(quot|apos|lt|gt|amp);/g, (_: string, entity: string) => ENTITIES[entity]!);

const OSC_TAG = /<(\/?)(\w+)((?:[^>"/']|"[^"]*"|'[^']*')*)(\/?)>/g;
const ATTRIBUTES = /(\w+)="([^"]*)"/g;

function attributes(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const match of raw.matchAll(ATTRIBUTES)) attrs[match[1]!] = decode(match[2]!);
  return attrs;
}

function element(type: OscElement["type"], attrs: Record<string, string>): OscElement {
  const parsed: OscElement = { type, id: Number(attrs.id), version: Number(attrs.version) || 0 };
  if (attrs.timestamp) parsed.timestamp = attrs.timestamp;
  if (attrs.changeset) parsed.changeset = Number(attrs.changeset);
  if (attrs.uid) parsed.uid = Number(attrs.uid);
  if (attrs.user) parsed.user = attrs.user;
  if (attrs.lat !== undefined) parsed.lat = Number(attrs.lat);
  if (attrs.lon !== undefined) parsed.lon = Number(attrs.lon);
  return parsed;
}

/**
 * Parses an OSM change file (the planet replication diffs, issue #416). The format only uses a
 * handful of machine-generated tags (osm, create/modify/delete, node/way/relation, tag/nd/member),
 * which a small tag scanner can handle: deleted elements carry no children at all.
 */
export function parseOsc(xml: string): OscChanges {
  const changes: OscChanges = { create: [], modify: [], remove: [] };
  let action: "create" | "modify" | "delete" | undefined;
  let element_: OscElement | undefined;
  for (const [, closing, name, rawAttributes, selfClosing] of xml.matchAll(OSC_TAG)) {
    if (closing) {
      if (element_ && name === element_.type) {
        (action === "delete" ? changes.remove : changes[action!]).push(element_);
        element_ = undefined;
      } else if (name === action) {
        action = undefined;
      }
      continue;
    }
    if (!element_) {
      if (!action) {
        if (name === "create" || name === "modify" || name === "delete") action = name;
        continue;
      }
      if (name === "node" || name === "way" || name === "relation") {
        element_ = element(name, attributes(rawAttributes!));
        if (selfClosing) {
          (action === "delete" ? changes.remove : changes[action!]).push(element_);
          element_ = undefined;
        }
      }
      continue;
    }
    const attrs = attributes(rawAttributes!);
    if (name === "tag") {
      (element_.tags ??= {})[attrs.k!] = attrs.v!;
    } else if (name === "nd") {
      (element_.nodes ??= []).push(Number(attrs.ref));
    } else if (name === "member") {
      (element_.members ??= []).push({ type: attrs.type!, ref: Number(attrs.ref), role: attrs.role ?? "" });
    }
  }
  return changes;
}

/**
 * Folds parsed changes onto an element index of a raw cache (`type/id` keys), in order. Returns the
 * changed elements that match `selector` and now wait for a coordinate re-fetch from Overpass (.osc
 * files only carry node references), removing them from the index: they are re-added when the
 * re-fetch returns. Elements whose new tags no longer match are pruned, deletions are applied, and
 * changes older than the cached version (an already-applied diff) are skipped.
 */
export function applyOsc(
  byId: Map<string, OsmFeature>,
  changes: OscChanges,
  selector: (tags: Record<string, string>) => boolean,
): Map<string, OscElement> {
  const refetch = new Map<string, OscElement>();
  for (const changed of [...changes.create, ...changes.modify]) {
    const key = `${changed.type}/${changed.id}`;
    const existing = byId.get(key);
    if (existing && (existing.version ?? 0) >= changed.version) continue;
    byId.delete(key);
    if (selector(changed.tags ?? {})) refetch.set(key, changed);
  }
  for (const removed of changes.remove) {
    const key = `${removed.type}/${removed.id}`;
    const existing = byId.get(key);
    if (existing && (existing.version ?? 0) <= removed.version) byId.delete(key);
  }
  return refetch;
}
