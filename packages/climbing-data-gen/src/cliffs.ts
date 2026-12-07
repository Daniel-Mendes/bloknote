import { existsSync, readFileSync, renameSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { HIERARCHY_INDEX } from "@bloknote/reverse-geocoding-data";
import { downloadOverpassData } from "./download.ts";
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

/**
 * The worldwide download split in one query per continent (issue #416), each restricted to the
 * bounding box of the continent in the hierarchy index — the same regions the cliffs are later
 * geolocated into, so nothing that ends up in a regional cliffs.json can be missed. The boxes
 * overlap, and the merge deduplicates by element id, which makes the split safe: a cliff crossing
 * a box border is fetched by both neighbors and kept once.
 */
export function cliffZones(): { name: string; query: string }[] {
  const margin = 0.25;
  const world = JSON.parse(readFileSync(HIERARCHY_INDEX, "utf8")).world as Record<
    string,
    { _bbox?: { x0: number; x1: number; y0: number; y1: number } }
  >;
  return Object.entries(world)
    .filter(([name, node]) => name !== "_bbox" && node?._bbox)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, node]) => {
      const { x0, x1, y0, y1 } = node._bbox!;
      // Overpass longitudes are [-180, 180]: the world bbox of the hierarchy index goes beyond
      // both (dateline-crossing regions), so clamp
      const bbox = [
        Math.max(-90, y0 - margin),
        Math.max(-180, x0 - margin),
        Math.min(90, y1 + margin),
        Math.min(180, x1 + margin),
      ];
      return { name, query: `[out:json][timeout:1800];\nnwr["natural"="cliff"](${bbox.join(",")});\nout geom;` };
    });
}

export async function downloadCliffsData(
  outputFilePath: string,
  { force = false, onRetry }: { force?: boolean; onRetry?: (error: string) => void } = {},
): Promise<string> {
  if (!force && existsSync(outputFilePath)) {
    try {
      const cached = JSON.parse(readFileSync(outputFilePath, "utf8"));
      if (Array.isArray(cached.elements)) {
        console.log(`Using cached cliffs data from ${outputFilePath}`);
        return outputFilePath;
      }
    } catch {
      // Truncated or corrupted cache (e.g. cancelled CI job): fall through to a fresh download.
    }
    console.warn(`Invalid cliffs data cache at ${outputFilePath}: downloading a fresh copy`);
  }

  const zones = cliffZones();

  if (zones.length === 0) {
    // No hierarchy index (reverse-geocoding-data not built): fall back to one worldwide query
    return downloadOverpassData(WORLD_CLIFFS_QUERY, outputFilePath, {
      force,
      onRetry,
      subject: "cliffs data",
      // The worldwide query runs far longer than the overpass.ch free plan allows (measured 244 s
      // in December 2026, cap 60 s), so it keeps using the official instance (issue #285).
      overpassCh: false,
    });
  }

  // One cached download per continent, then a deduplicating merge into the single raw cache that
  // generateCliffFiles reads. Zone caches are kept, so a failed run only re-downloads the missing
  // continents on the next one.
  const byId = new Map<string, OverpassRequest["elements"][number]>();
  let base: OverpassRequest | undefined;
  let timestamp = "";
  let totalElements = 0;
  for (const { name, query } of zones) {
    const zoneFile = join(dirname(outputFilePath), `cliffs-${name}.json`);
    await downloadOverpassData(query, zoneFile, {
      force,
      onRetry,
      subject: `cliffs data (${name})`,
      overpassCh: false,
    });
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
    `cliffs: merged ${merged.elements.length} cliffs from ${zones.length} continents ` +
      `(${totalElements - byId.size} duplicates removed in the overlapping boxes, data of ${timestamp})`,
  );
  return outputFilePath;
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
