import { existsSync, readFileSync } from "fs";
import { join } from "path";

/** Directory holding the raw OSM caches and the generated static API (crates/data-gen) */
const dataDirectory = (() => {
  let dir = import.meta.dirname;
  // When building with SvelteKit, import.meta.dirname points into .svelte-kit: remap it back to
  // this file's source location, which sits four levels below packages/
  if (dir.includes(".svelte-kit")) {
    dir = join(dir.slice(0, dir.indexOf(".svelte-kit")), "src/lib/server");
  }
  return join(dir, "../../../../climbing-data");
})();

export const OUT_DIR = join(dataDirectory, "build");
/** Raw worldwide Overpass result containing climbing features and their dependencies */
export const CLIMBING_DATA_FILE = join(dataDirectory, "src", "climbing.json");

// Load packages/app/.env.local so that the overpass.ch API key is configured in a single place
// (issue #285): Vite reads it for the app bundle, and this makes it visible to the data pipeline
// too. Real environment variables take precedence over the file.
const appEnvFile = join(dataDirectory, "../app/.env.local");
if (existsSync(appEnvFile)) {
  for (const line of readFileSync(appEnvFile, "utf8").split("\n")) {
    const [, key, value] = line.match(/^([A-Z0-9_]+)=(.*)$/) ?? [];
    if (key && process.env[key] === undefined) {
      process.env[key] = value!.trim().replace(/^["']|["']$/g, "");
    }
  }
}
