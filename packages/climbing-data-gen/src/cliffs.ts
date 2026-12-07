import { existsSync, openSync, readFileSync, readSync, closeSync, readdirSync, renameSync, rmSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { HIERARCHY_INDEX } from "@bloknote/reverse-geocoding-data";
import { ensureFreshOverpassData, runPool } from "./replication.ts";
import { ReverseGeolocator } from "./reverse-geolocation.ts";
import type { CliffPoint, OverpassRequest, RegionCliffs } from "./types.ts";

/**
 * Cliffs are downloaded on the build only (issue #55): there are more than a million of them
 * worldwide, which is too much for a client query, but per region and on demand (the app
 * downloads the cliffs.json of a region at high zoom) it stays reasonable. `out geom` gives cliff
 * ways their geometry, which the map draws as lines (issue #246, #415): the app fetches full
 * elements from the OSM API when editing. Relations only get their representative point: their
 * multi-member geometry is too bulky for the client.
 */
export const WORLD_CLIFFS_QUERY = `
[out:json][timeout:1800];
nwr["natural"="cliff"];
out geom;`;

/** Predicate matching the tags selected by WORLD_CLIFFS_QUERY (issue #416) */
export const matchesWorldCliffsQuery = (tags: Record<string, string>): boolean => tags.natural === "cliff";

interface BBox {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** Longest bbox dimension a single cliffs query may span (issue #416) */
const ZONE_MAX_DEGREES = 20;
/** Overlap of neighboring zone boxes: a cliff crossing a border is fetched twice and kept once */
const ZONE_MARGIN = 0.25;

/**
 * The worldwide download split into one query per zone (issue #416): the hierarchy index is walked
 * down from the continents, packing sibling regions into groups whose bounding box stays within
 * ZONE_MAX_DEGREES — small enough for the overpass.ch free plan (60 s cap, issue #285), while the
 * deduplicating merge keeps the split safe. The zones come from the same regions the cliffs are
 * later geolocated into, so nothing that ends up in a regional cliffs.json can be missed.
 */
export function cliffZones(): { name: string; query: string }[] {
  let world: Record<string, { _bbox?: BBox }>;
  try {
    world = JSON.parse(readFileSync(HIERARCHY_INDEX, "utf8")).world;
  } catch {
    // No hierarchy index (reverse-geocoding-data not built): the caller falls back to one query
    return [];
  }
  const zones: { name: string; bbox: BBox }[] = [];
  const emit = (path: string[], bbox: BBox) => zones.push({ name: zoneName(path), bbox });
  const walk = (path: string[], node: { _bbox?: BBox } & Record<string, unknown>) => {
    const bbox = node._bbox;
    if (!bbox) return;
    const children = Object.keys(node).filter((key) => key !== "_bbox");
    const splittable = children.length > 0 && children.every((key) => !!(node[key] as { _bbox?: BBox })?._bbox);
    if (!splittable || Math.max(bbox.x1 - bbox.x0, bbox.y1 - bbox.y0) <= ZONE_MAX_DEGREES) {
      emit(path, bbox);
      return;
    }
    const packed = packSiblings(children.map((name) => ({ name, bbox: (node[name] as { _bbox: BBox })._bbox! })));
    for (const group of packed) {
      if (group.names.length === 1) walk([...path, group.names[0]!], node[group.names[0]!] as never);
      else emit([...path, ...group.names], group.bbox);
    }
  };
  for (const [name, node] of Object.entries(world)) {
    if (name !== "_bbox") walk([name], node as never);
  }
  return zones.map(({ name, bbox }) => ({ name, query: cliffsZoneQuery(bbox) }));
}

/** Zone names are cache file names: cap them, staying unique with a hash of the full path */
const MAX_ZONE_NAME = 120;

function zoneName(path: string[]): string {
  const name = path.join("-");
  if (name.length <= MAX_ZONE_NAME) return name;
  const hash = [...name].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 0).toString(36);
  return `${name.slice(0, MAX_ZONE_NAME)}-${hash}`;
}

/** Greedily packs sibling regions into contiguous groups whose union bbox fits ZONE_MAX_DEGREES */
function packSiblings(children: { name: string; bbox: BBox }[]): { names: string[]; bbox: BBox }[] {
  const groups: { names: string[]; bbox: BBox }[] = [];
  for (const { name, bbox } of [...children].sort((a, b) => a.bbox.y0 - b.bbox.y0 || a.bbox.x0 - b.bbox.x0)) {
    const group = groups.at(-1);
    const merged =
      group && {
        x0: Math.min(group.bbox.x0, bbox.x0),
        x1: Math.max(group.bbox.x1, bbox.x1),
        y0: Math.min(group.bbox.y0, bbox.y0),
        y1: Math.max(group.bbox.y1, bbox.y1),
      };
    if (merged && Math.max(merged.x1 - merged.x0, merged.y1 - merged.y0) <= ZONE_MAX_DEGREES) {
      group.names.push(name);
      group.bbox = merged;
    } else {
      groups.push({ names: [name], bbox: { ...bbox } });
    }
  }
  return groups;
}

function cliffsZoneQuery({ x0, x1, y0, y1 }: BBox): string {
  // Overpass longitudes are [-180, 180]: hierarchy bboxes can go beyond both (dateline-crossing regions)
  const bbox = [
    Math.max(-90, y0 - ZONE_MARGIN),
    Math.max(-180, x0 - ZONE_MARGIN),
    Math.min(90, y1 + ZONE_MARGIN),
    Math.min(180, x1 + ZONE_MARGIN),
  ];
  return `[out:json][timeout:600];\nnwr["natural"="cliff"](${bbox.join(",")});\nout geom;`;
}

/** At most two zones in parallel: Overpass etiquette, and the caches are heavy to hold in memory */
const ZONES_IN_PARALLEL = 2;

export async function downloadCliffsData(
  outputFilePath: string,
  { force = false, onRetry }: { force?: boolean; onRetry?: (error: string) => void } = {},
): Promise<string> {
  const zones = cliffZones();
  const directory = dirname(outputFilePath);

  if (zones.length === 0) {
    // No hierarchy index (reverse-geocoding-data not built): one worldwide query as bootstrap. It
    // runs far longer than the overpass.ch free plan allows (measured 244 s in December 2026, cap
    // 60 s), so it keeps using the official instance (issue #285).
    return ensureFreshOverpassData(outputFilePath, WORLD_CLIFFS_QUERY, {
      selector: matchesWorldCliffsQuery,
      filterKey: "cliffs",
      out: "geom",
      subject: "cliffs data",
      force,
      onRetry,
      overpassCh: false,
    });
  }

  // One cache per zone (issue #416), kept current with the OSM replication diffs and bootstrapped
  // from Overpass only when missing or too old: a failed run retries the failed zones only.
  await runPool(zones, ZONES_IN_PARALLEL, async ({ name, query }) => {
    await ensureFreshOverpassData(join(directory, `cliffs-${name}.json`), query, {
      selector: matchesWorldCliffsQuery,
      filterKey: "cliffs",
      out: "geom",
      subject: `cliffs data (${name})`,
      force,
      onRetry,
    });
  });

  // Zone caches of a previous, different split would pollute the merge
  for (const file of readdirSync(directory)) {
    if (/^cliffs-.+\.json$/.test(file) && !zones.some(({ name }) => file === `cliffs-${name}.json`)) {
      console.warn(`Removing obsolete cliffs zone cache ${file}`);
      rmSync(join(directory, file));
    }
  }

  // The merge is skipped when no zone cache advanced past the merged one: the daily runs only
  // apply diffs, and re-merging the ~2 GB of zone caches takes minutes for nothing
  const newestZone = zones.map(({ name }) => peekTimestamp(join(directory, `cliffs-${name}.json`))).sort().at(-1) ?? "";
  const mergedTimestamp = existsSync(outputFilePath) ? peekTimestamp(outputFilePath) : "";
  if (mergedTimestamp && mergedTimestamp >= newestZone) {
    console.log(`Using cached cliffs data from ${outputFilePath} (data of ${mergedTimestamp})`);
    return outputFilePath;
  }

  // Deduplicating merge into the single raw cache that generateCliffFiles reads: a cliff crossing
  // a zone border is fetched by both neighbors and kept once
  const byId = new Map<string, OverpassRequest["elements"][number]>();
  let base: OverpassRequest | undefined;
  let timestamp = "";
  let totalElements = 0;
  for (const { name } of zones) {
    const zoneFile = join(directory, `cliffs-${name}.json`);
    const zone: OverpassRequest = JSON.parse(readFileSync(zoneFile, "utf8"));
    base ??= zone;
    timestamp = [timestamp, zone.osm3s?.timestamp_osm_base ?? ""].sort().at(-1)!;
    totalElements += zone.elements.length;
    for (const element of zone.elements) byId.set(`${element.type}/${element.id}`, element);
  }

  const merged: OverpassRequest = {
    ...base!,
    osm3s: { ...base!.osm3s, timestamp_osm_base: timestamp },
    elements: [...byId.values()],
  };
  const temporaryPath = `${outputFilePath}.tmp`;
  writeFileSync(temporaryPath, JSON.stringify(merged));
  renameSync(temporaryPath, outputFilePath);
  console.log(
    `cliffs: merged ${merged.elements.length} cliffs from ${zones.length} zones ` +
      `(${totalElements - byId.size} duplicates removed in the overlapping boxes, data of ${timestamp})`,
  );
  return outputFilePath;
}

/** Reads `osm3s.timestamp_osm_base` from the start of an Overpass JSON file, without parsing it */
function peekTimestamp(file: string): string {
  const handle = openSync(file, "r");
  try {
    const buffer = Buffer.alloc(2048);
    const read = readSync(handle, buffer, 0, buffer.length, 0);
    return buffer.toString("utf8", 0, read).match(/"timestamp_osm_base":"([^"]+)"/)?.[1] ?? "";
  } finally {
    closeSync(handle);
  }
}

/** Cap on the number of coordinates kept per cliff way, to bound the size of cliffs.json */
const MAX_GEOMETRY_POINTS = 100;

/** Budget of geometry coordinates per regional cliffs.json, to bound what the app downloads at zoom 18+ (issue #415) */
const MAX_REGION_GEOMETRY_POINTS = 400_000;

/** Keeps the first, last, and an even spread of `maxPoints` coordinates in between */
function decimateGeometry(points: [number, number][], maxPoints = MAX_GEOMETRY_POINTS): [number, number][] | undefined {
  if (points.length < 2) return undefined;
  if (points.length <= maxPoints) return points;
  const step = (points.length - 1) / (maxPoints - 1);
  const kept: [number, number][] = [];
  for (let i = 0; i < maxPoints; i++) {
    kept.push(points[Math.round(i * step)]!);
  }
  return kept;
}

function toCliffPoint(el: OverpassRequest["elements"][number]): CliffPoint | undefined {
  // `out geom` gives ways their full geometry and relations their members' geometry, but no
  // `center`: combining it with the `center` qualifier is not possible, and dropping the geometry
  // left only points in cliffs.json (issue #415). The representative point is the middle of the
  // geometry, so long cliffs geolocate like before.
  type Point = { lat: number; lon: number };
  type WayElement = Extract<OverpassRequest["elements"][number], { type: "way" }> & { geometry?: Point[] };
  type RelationElement = Omit<Extract<OverpassRequest["elements"][number], { type: "relation" }>, "members"> & {
    members: { type: string; ref: number; role: string; geometry?: Point[] }[];
  };
  const geometry: Point[] | undefined =
    el.type === "way"
      ? (el as WayElement).geometry
      : el.type === "relation"
        ? (el as RelationElement).members.find((member) => member.geometry)?.geometry
        : undefined;
  const coordinates: Point | undefined = el.type === "node" ? el : geometry?.at(Math.floor(geometry.length / 2));
  if (!coordinates) return;
  const tags = el.tags ?? {};
  // Cliff ways carry their geometry so the map can draw them as lines (issue #246); relations
  // fall back to their representative point
  const line: [number, number][] | undefined =
    el.type === "way" && geometry ? decimateGeometry(geometry.map((point) => [point.lon, point.lat])) : undefined;
  return {
    id: `${el.type[0]}${el.id}`,
    lon: coordinates.lon,
    lat: coordinates.lat,
    name: tags.name || tags.official_name || undefined,
    geometry: line,
  };
}

/**
 * Geolocates every cached cliff like the climbing places, and writes a `cliffs.json` file in
 * each region directory that already exists (i.e. holds climbing data): cliffs in regions
 * without any crag are unreachable in the app, so they are dropped.
 */
export async function generateCliffFiles(options: {
  geoIndexFile: string;
  reverseGeocodingDataDirectory: string;
  cliffsDataFile: string;
  outApiDirectory: string;
  maxCacheSize?: number;
}) {
  if (!existsSync(options.cliffsDataFile)) {
    throw new Error(`Missing cliffs data: Please ensure ${options.cliffsDataFile} exists.`);
  }
  const rawData: OverpassRequest = JSON.parse(readFileSync(options.cliffsDataFile, "utf8"));
  const timestamp = rawData.osm3s?.timestamp_osm_base ?? "";

  const geolocator = new ReverseGeolocator(
    options.geoIndexFile,
    options.reverseGeocodingDataDirectory,
    options.maxCacheSize,
  );

  /** Cliffs by region path relative to the API directory (`world/americas/.../laurentides`) */
  const byRegion = new Map<string, CliffPoint[]>();
  let outside = 0;
  for (const el of rawData.elements) {
    const point = toCliffPoint(el);
    if (!point) continue;
    // The center of a long cliff way can fall outside of its region on the borders: acceptable,
    // only the crags displayed next to it matter.
    const location = geolocator.geolocate(point.lon, point.lat);
    if (!location) {
      outside++;
      continue;
    }
    const region = location.join("/");
    let cliffs = byRegion.get(region);
    if (!cliffs) byRegion.set(region, (cliffs = []));
    cliffs.push(point);
  }

  let written = 0;
  for (const [region, cliffs] of byRegion) {
    const target = join(options.outApiDirectory, region, "cliffs.json");
    // Only regions generated by the climbing data pipeline exist
    if (!existsSync(dirname(target))) continue;
    // Cliff-dense regions (Utah has ~50k cliff ways) would download tens of MB at zoom 18+: when
    // the region exceeds the coordinate budget, every cliff line is thinned proportionally, keeping
    // its shape (issue #415)
    const totalPoints = cliffs.reduce((sum, cliff) => sum + (cliff.geometry?.length ?? 0), 0);
    const thinning = totalPoints / MAX_REGION_GEOMETRY_POINTS;
    if (thinning > 1) {
      for (const cliff of cliffs) {
        if (!cliff.geometry) continue;
        cliff.geometry = decimateGeometry(cliff.geometry, Math.max(2, Math.round(cliff.geometry.length / thinning)));
      }
    }
    const data: RegionCliffs = { timestamp, cliffs };
    writeFileSync(target, JSON.stringify(data));
    written++;
  }
  console.info(
    `cliffs: ${byRegion.size} regions with cliffs, ${written} files written, ${outside} outside of every region`,
  );
}
