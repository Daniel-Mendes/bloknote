# Climbing data

Generate a static API for the climbing data of the whole world from Overpass queries, organized
with the worldwide boundaries from `@bloknote/reverse-geocoding-data`.

## Usage

```bash
bun install
bun run build
```

## Download

The build bootstraps the raw caches with Overpass queries, then keeps them current with the OSM
replication diffs (issue #416): the `.osc` change files that planet.osm.org publishes every hour
and every day are applied on top of the cached snapshots, deleted elements are pruned, and the
changed ways and relations are re-fetched from Overpass with their coordinates. A full Overpass
download only happens when the cache is missing or older than a month, or when the incremental
update keeps failing — both methods are always tried before failing, and a stale cache is kept
when even the full download fails. Failed requests are retried with constant delays. Run
`bun run update` to force a full refresh and regenerate the API on demand.

The cliffs are split into one query per zone, derived from the hierarchy index and small enough
for the overpass.ch free plan (60 s cap, issue #416). The zones overlap and the merge
deduplicates by element id, so nothing is missed on the borders.

## Structure

It writes the regional static API under `build/world/`, including `data.json` and `children.json`
for each directory, plus `download.json`, `data-version.json`, optional RSS feeds, and cliff data.
Climbing places outside every region are skipped.

`build/osm-index/` contains sharded OSM-ID-to-slug lookup files named
`node-N.json`, `way-N.json`, and `relation-N.json`, where `N` is the OSM ID modulo 1024. The app
fetches only the matching shard to resolve an old or shared OSM ID to its current page, and copies
the shards to `build/api/osm-index/` when it builds the static site.

The reverse-geocoding package's source boundary files remain build inputs for data generation and
the boundary editor. Only its generated `output/hierarchy-index.json` is included in the app build;
the editor downloads the source GeoJSON files directly from this repository on GitHub.
