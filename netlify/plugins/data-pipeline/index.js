import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Local Netlify Build plugin for the data pipeline, the Netlify counterpart of the caching and
 * "Verify deployment contents" steps of .github/workflows/deploy.yml.
 */

// The repository root, found by walking up from this plugin until the data pipeline crate shows up
let ROOT = dirname(fileURLToPath(import.meta.url));
while (!existsSync(join(ROOT, "crates/data-gen/Cargo.toml")) && ROOT !== dirname(ROOT)) {
  ROOT = dirname(ROOT);
}

/**
 * Cached between builds:
 * - the raw Overpass responses (~2 GB, slow to download): later builds only apply the OSM
 *   replication diffs on top of them, and the RSS feeds keep their previous versions;
 * - the Rust build of crates/data-gen (Netlify only caches `target` for a Cargo.toml in the base
 *   directory).
 */
const CACHED_PATHS = [join(ROOT, "packages/climbing-data/src"), join(ROOT, "crates/data-gen/target")];

const REQUIRED_FILES = [
  "404.html",
  "world.html",
  "grade-comparison.html",
  "edit-map.html",
  "api/world/data.json",
  ...["africa", "americas", "asia", "europe", "oceania"].map((continent) => `api/world/${continent}/data.json`),
];

export const onPreBuild = async ({ utils }) => {
  for (const path of CACHED_PATHS) {
    const restored = await utils.cache.restore(path);
    console.log(`${restored ? "Restored" : "No cache for"} ${path}`);
  }
};

export const onPostBuild = async ({ constants, utils }) => {
  // Saved before the checks, so the expensive downloads are kept even if the site is incomplete
  for (const path of CACHED_PATHS) {
    if (existsSync(path)) await utils.cache.save(path, { move: true });
  }

  const missing = REQUIRED_FILES.filter((file) => !existsSync(join(constants.PUBLISH_DIR, file)));
  if (missing.length > 0) {
    utils.build.failBuild(`The generated site is incomplete, missing: ${missing.join(", ")}`);
  }
};
