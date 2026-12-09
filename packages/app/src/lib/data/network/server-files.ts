import { building } from "$app/env";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { OUT_DIR } from "#lib/server/config.js";
import type { ApiFile } from "./api-url";

/** Reads a generated file directly, for server side rendering and prerendering. */

// While prerendering, every page re-reads its whole ancestor chain: without a cache the root
// data.json alone would be read and parsed once per page (~95k times per build). The cache is an
// LRU bounded by total source bytes: hot ancestors stay, leaf files read once are evicted.
const CACHE_MAX_BYTES = 512 * 1024 * 1024;
const cache = new Map<string, { value: unknown; bytes: number }>();
let cacheBytes = 0;

export async function readApiJson<T>(slug: string, file: ApiFile): Promise<T | undefined> {
  const path = join(OUT_DIR, "world", slug, file);
  // Only while building: a long-running SSR server must pick up regenerated files
  if (building) {
    const cached = cache.get(path);
    if (cached) {
      cache.delete(path);
      cache.set(path, cached);
      return cached.value as T;
    }
  }
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw cause;
  }
  const value = JSON.parse(text);
  if (building) {
    cacheBytes += text.length;
    cache.set(path, { value, bytes: text.length });
    while (cacheBytes > CACHE_MAX_BYTES && cache.size > 0) {
      const [oldestPath, oldest] = cache.entries().next().value!;
      cacheBytes -= oldest.bytes;
      cache.delete(oldestPath);
    }
  }
  return value as T;
}
