export type BasicOsmType = "node" | "way" | "relation";
export type OsmIdentifier = `${BasicOsmType}:${number}`;

export function getStaticIdentifier(
  type: BasicOsmType,
  id: number,
): OsmIdentifier {
  return `${type}:${id}`;
}

export function getTypeAndIdFromStaticIdentifier(identifier: OsmIdentifier): {
  type: BasicOsmType;
  id: number;
} {
  const [type, id] = identifier.split(":", 2);
  return { type: type as BasicOsmType, id: parseInt(id!) };
}

/** Returns the timestamp encoded in a TID-keyed AT-URI, if its record key is a valid TID. */
export function getAtUriRecordCreatedAt(uri: string): string | undefined {
  const parts = uri.split("/");
  const [scheme, separator, authority, collection, rkey] = parts;
  if (
    parts.length !== 5 ||
    scheme !== "at:" ||
    separator !== "" ||
    !authority ||
    !collection ||
    !rkey ||
    !/^[2-7][234567abcdefghijklmnopqrstuvwxyz]{12}$/.test(rkey)
  ) {
    return undefined;
  }

  const alphabet = "234567abcdefghijklmnopqrstuvwxyz";
  let tid = 0n;
  for (const char of rkey) {
    tid = tid * 32n + BigInt(alphabet.indexOf(char));
  }

  const timestampMs = Number((tid >> 10n) / 1000n);
  const date = new Date(timestampMs);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

/** The OSM feature referenced by an `id` query value like `relation-123`, if any. */
export function parseOsmPathSegment(
  segment: string,
): { type: BasicOsmType; id: number } | undefined {
  const match = /^(node|way|relation)-(\d+)$/.exec(segment);
  if (!match) return undefined;
  return { type: match[1] as BasicOsmType, id: parseInt(match[2]!) };
}

/** Index files are sharded so that the app downloads only a small part of them. */
export const OSM_INDEX_BUCKETS = 1024;

export function osmIndexFile(type: BasicOsmType, id: number): string {
  return `osm-index/${type}-${id % OSM_INDEX_BUCKETS}.json`;
}
