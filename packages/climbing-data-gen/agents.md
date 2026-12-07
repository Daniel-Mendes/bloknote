# `packages/climbing-data-gen` Agent Guidelines

`packages/climbing-data-gen` generates the static JSON world API consumed by the frontend. It pairs worldwide OpenStreetMap climbing data with the geographic boundary regions defined in `@bloknote/reverse-geocoding-data`.

---

## 1. Pipeline Architecture

```text
Overpass API (sport=climbing) + OSM replication diffs (issue #416)
          |
          v
  src/climbing.json (cached raw OSM response, kept current with the diffs)
          |
          +<-- @bloknote/reverse-geocoding-data (output/hierarchy-index.json)
          |
          v
  Point-in-Polygon Geolocation Walker
  (first sibling boundary containing point wins)
          |
          v
  build/
    |-- world/.../<region>/
    |     |-- data.json      (clustered climbing feature for this region)
    |     |-- children.json  (direct children, used for tree navigation)
    |     |-- feed.xml       (RSS feed of recent subtree edits, one post per OpenStreetMap changeset, only written when recent items exist)
    |-- world/download.json  (flat record of every feature, keyed by slug)
    |-- world/data-version.json (date-based version number (YYYYMMDD) and generation timestamp, used for client change detection and data age display)
    |-- world/.../<region>/cliffs.json (natural=cliff points of the region; cliff ways carry their decimated line geometry so the map draws them as lines, thinned to a per-region coordinate budget; only written in regions holding climbing data; downloaded by the app at zoom 18+ on a selected crag, issue #55)
    `-- osm-index/node-*.json   (sharded OSM node index for live OSM lookups)
```

---

## 2. Key Modules

- **`src/download.ts`**: Low-level Overpass access: POSTs queries with raw `https.request` (Overpass sends response headers only when the whole query is done), retries with 60s delays on timeout, and caches raw JSON responses.
- **`src/replication.ts`**: Keeps the raw caches current with the **OSM replication diffs** (issue #416): `diffWindow` resolves which hourly/daily `.osc` change files from planet.osm.org cover the time since the cached snapshot (bootstrap with Overpass when it is older than a month), `updateCacheWithDiffs` parses them (`src/osc.ts`, with version guards) and re-fetches the changed ways and relations with coordinates from Overpass in one explicit-id query per chunk, pruning deleted elements. `ensureFreshOverpassData` always tries both methods before failing, and keeps a stale usable cache when even the full download fails. Also hosts `downloadClimbingData` (worldwide climbing query, applied on top of the cache in `src/climbing.json`).
- **`src/reverse-geolocation.ts`**: Evaluates point coordinates against the hierarchy bounding box index (`HIERARCHY_INDEX`), then performs precise Turf point-in-polygon checks on leaf GeoJSON boundaries.
- **`src/static-api-generator.ts`**: Partitions climbing places into regional directory buckets, writes per-region `data.json`, `children.json`, and `feed.xml` (see `src/rss.ts`: one post per OpenStreetMap changeset, grouped from the Overpass metadata itself), and assembles the top-level `download.json` (every feature in one flat record) plus `data-version.json` (a date-based version number YYYYMMDD and the generation timestamp).
- **`src/world-points.ts`**: Extracts lightweight point coordinates and attributes for fast spatial sorting and map rendering.
- **`src/cliffs.ts`**: Downloads every `natural=cliff` worldwide with `out geom`, **split into one query per zone derived from the hierarchy index** (issue #416): the index is walked down from the continents, packing sibling regions into groups whose bbox stays within 20° — small enough for the overpass.ch free plan (60 s cap), with automatic fallback to the official instance for the few zones that still exceed it. The zones overlap and the per-zone caches (`src/cliffs-<zone>.json`) are merged with a by-id dedup into `src/cliffs.json`, so a cliff crossing a border is fetched twice and kept once. Each zone cache is kept current with the OSM replication diffs (see `src/replication.ts`), and the merge is skipped when no zone advanced. Cliff ways keep up to 100 coordinates each, and cliff-dense regions are thinned proportionally to a per-region coordinate budget (`MAX_REGION_GEOMETRY_POINTS`) to bound the client download (issue #415). A failed cliff download only logs a warning: the climbing API is already generated at that point.
- **CI caching**: `src/climbing.json`, `src/cliffs.json` and the per-zone `src/cliffs-*.json` are gitignored and cached in `.github/workflows/deploy.yml` with a weekly key, so a full Overpass bootstrap runs at most once a week and the replication diffs keep the caches fresh the rest of the time (issue #416). A corrupt cache falls back to a fresh download; bump the cache key suffix to force a refresh.

---

## 3. Commands

```bash
# Generate static API using cached src/climbing.json
bun run build

# Refresh climbing cache from Overpass and regenerate API
bun run update
```

---

## 4. Agent Warnings

- **Large Datasets**: `src/climbing.json` is tens of MB and the `build/` output directory contains hundreds of thousands of files across gigabytes. Never run unfiltered file searches or recursive grep over this directory.
- **Deterministic Placement**: A climbing place is assigned to the first sibling by alphabetical slug whose boundary polygon contains it. Points outside of all boundaries are dropped.
- **Client Sync Is a Full Redownload**: The app compares `world/data-version.json` (a date-based version number YYYYMMDD plus a generation timestamp) against the version marker stored in the browser. On any mismatch, it shows a prompt banner (with the age of the local data) asking the user to redownload; it does not download silently. The prompt also appears when a visited page reveals newer OSM data than the local dataset (`OsmUser.refreshItem` compares OSM object versions), or on the periodic 6-hour check. There is no incremental/delta update mechanism; keep `download.json` compact because every user pays for it (~42 MB raw / ~6 MB gzipped) on every dataset change.
- **Overpass Header Latency**: Overpass sends response headers only when the whole query is done. `src/download.ts` uses raw `https.request` (not `fetch`, which gives up after 5 minutes) and retries up to 10 times with 60 s delays, so a refresh can legitimately run for many minutes.
