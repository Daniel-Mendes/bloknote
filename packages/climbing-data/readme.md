# Climbing data

Raw OSM caches and the generated static API for the climbing data of the whole world, organized
with the worldwide boundaries from `@bloknote/reverse-geocoding-data`. The generation pipeline is
the Rust binary in [`crates/data-gen`](../../crates/data-gen) — run it with:

```bash
bun run build:climbing-data
```

See [agents.md](./agents.md) for the pipeline architecture and the update model.

## Download

The pipeline bootstraps the raw caches with Overpass queries, then keeps them current with the OSM
replication diffs (issue #416): the `.osc` change files that planet.osm.org publishes every hour
and every day are applied on top of the cached snapshots, deleted elements are pruned, and the
changed ways and relations are re-fetched from Overpass with their coordinates. A full Overpass
download only happens when a cache is missing or older than a month, or explicitly with
`--redownload` when a drifted cache cannot be fixed by the diffs.

The cliffs are split into one query per zone, derived from the hierarchy index and small enough
for the overpass.ch free plan (60 s cap, issue #416). The zones overlap and the merge
deduplicates by element id, so nothing is missed on the borders.

## Structure

It writes the regional static API under `build/world/`, including `data.json` and `children.json`
for each directory, plus `download.json`, `data-version.json`, optional RSS feeds, and cliff data.
Climbing places outside every region are skipped. They are listed in
`world/diagnostics.json`, together with duplicate paths and roots without
coordinates; the `/diagnostics` page of the app reads that file and re-queries
every impacted place from OSM on open (issue #420).

`build/osm-index/` contains sharded OSM-ID-to-slug lookup files named
`node-N.json`, `way-N.json`, and `relation-N.json`, where `N` is the OSM ID modulo 1024. The app
fetches only the matching shard to resolve an old or shared OSM ID to its current page, and copies
the shards to `build/api/osm-index/` when it builds the static site.

Route parts — the bottom/top points of a route way, and the members of a route grouping relation
(`type=route`, e.g. the split segments of a via ferrata) and their own points — carry no page: the
parent route is the single entry, and its OSM data view shows the parts. They still get a
`data.json` at a positional slug nested under the route (`.../0`, `.../0/1`), and they are part of
`children.json`, `download.json` and the RSS feeds, so the whole data stays downloadable. In the
feeds, a change of a part shows up under its parent route and links to the parent route page. The
app omits them when parsing the dataset (children of a route element are not tree items, stats, map
elements, search results or diagnostics), and the osm-index does not reference them.

The reverse-geocoding package's source boundary files remain build inputs for data generation and
the boundary editor. Only its generated `output/hierarchy-index.json` is included in the app build;
the editor downloads the source GeoJSON files directly from this repository on GitHub.

