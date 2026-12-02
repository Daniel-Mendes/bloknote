# Climbing data

Generate a static API for the climbing data of the whole world from Overpass queries, organized
with the worldwide boundaries from `@bloknote/reverse-geocoding-data`.

## Usage

```bash
bun install
bun run build
```

## Download

The build downloads one worldwide Overpass result containing every `sport=climbing` element with
its center. The response is cached in `src/climbing.json`, so normal builds reuse it. Failed
requests are retried up to 10 times with a constant 60-second delay. Run `bun run update` to refresh
the cache and regenerate the API on demand.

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
