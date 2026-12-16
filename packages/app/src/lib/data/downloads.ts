import { browser } from "$app/env";
import { localDb } from "./db/local-db.svelte.js";
import { getImagesFromTags } from "../components/topo/topo-helpers.js";
import type { Tags } from "osm-api";

/**
 * Offline storage accounting and Wikimedia Commons image downloading (issue #579). The sizes come
 * from the Cache Storage of the service worker (packages/app/src/service-worker) plus the storage
 * estimate of the browser; images are downloaded through the service worker, which keeps them in
 * its dedicated Commons cache across app and dataset updates.
 */

const APP_CACHE = "app-v1";
const MAP_TILES_CACHE = "map-tiles-v1";
const COMMONS_IMAGES_CACHE = "commons-images-v1";

export interface StorageUsage {
  /** The app shell and the cached map tiles */
  app: number;
  /** The SQLite climbing dataset (everything else the browser stores) */
  data: number;
  /** The downloaded Commons images */
  images: number;
  /** What is still available before the browser quota is reached */
  rest: number;
}

/** Sum of the body sizes of one cache, best effort: opaque cross-origin responses report nothing */
async function cacheBytes(name: string): Promise<number> {
  try {
    const cache = await caches.open(name);
    let size = 0;
    for (const request of await cache.keys()) {
      const response = await cache.match(request);
      if (!response) continue;
      const length = Number(response.headers.get("content-length"));
      size += Number.isInteger(length) && length > 0 ? length : (await response.blob()).size;
    }
    return size;
  } catch {
    return 0;
  }
}

export async function getStorageUsage(): Promise<StorageUsage | undefined> {
  if (!browser || !navigator.storage?.estimate) return undefined;
  const [pages, tiles, images, estimate] = await Promise.all([
    cacheBytes(APP_CACHE),
    cacheBytes(MAP_TILES_CACHE),
    cacheBytes(COMMONS_IMAGES_CACHE),
    navigator.storage.estimate(),
  ]);
  const app = pages + tiles;
  const used = estimate.usage ?? app + images;
  return {
    app,
    images,
    data: Math.max(0, used - app - images),
    rest: Math.max(0, (estimate.quota ?? 0) - used),
  };
}

export interface OfflineImage {
  title: string;
  /** The URL the image viewer loads (Special:FilePath at the full width) */
  url: string;
}

/** Collects the unique Wikimedia Commons images referenced in the subtree of `slug` (issue #579) */
export async function collectSubtreeImages(slug: string): Promise<OfflineImage[]> {
  if (!localDb.ready) return [];
  const { data } = await localDb.getSubtreeElements(slug);
  const images = new Map<string, OfflineImage>();
  for (const element of Object.values(data)) {
    // Geographic folders carry no tags
    if (element.type === "geographic") continue;
    for (const image of getImagesFromTags((element as { tags?: Tags }).tags)) {
      // Bare upload.wikimedia.org or foreign URLs cannot be mapped to a cacheable FilePath URL
      if (/^https?:\/\//i.test(image.normalizedTitle)) continue;
      const title = image.normalizedTitle.replace(/^(file|image):/i, "").trim();
      if (!title || images.has(title.toLowerCase())) continue;
      images.set(title.toLowerCase(), {
        title,
        url: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(title)}?width=1600`,
      });
    }
  }
  return [...images.values()];
}

/** URLs of the images already stored in the Commons cache of the service worker */
export async function offlineImageUrls(): Promise<Set<string>> {
  try {
    const cache = await caches.open(COMMONS_IMAGES_CACHE);
    return new Set((await cache.keys()).map((request) => request.url));
  } catch {
    return new Set();
  }
}

/** Wikimedia asks heavy clients to stay well under ~200 requests per second (API guidelines):
 *  a few parallel downloads with a pause between them stay far below any limit (issue #579) */
const CONCURRENCY = 4;
const PAUSE_MS = 100;

/**
 * Fetches the images so the service worker caches them. Resolves the number of failures; the
 * successfully downloaded ones are answered offline from the Commons cache from now on.
 */
export async function downloadImages(
  images: OfflineImage[],
  onProgress: (done: number, total: number) => void,
): Promise<number> {
  let done = 0;
  let failed = 0;
  const queue = [...images];
  const worker = async () => {
    while (queue.length > 0) {
      const image = queue.shift();
      if (!image) return;
      try {
        // no-cors: Special:FilePath redirects cross-origin without CORS headers, so a cors request
        // would fail every time. The opaque response cannot be inspected, but the service worker
        // stores it in the Commons cache, which is the whole point of the download (issue #586).
        const response = await fetch(image.url, { mode: "no-cors" });
        if (response.type !== "opaque" && !response.ok) failed++;
      } catch {
        failed++;
      }
      done++;
      onProgress(done, images.length);
      await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  return failed;
}

/** Human-readable byte size, like "1.2 GB" */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes;
  let unit = -1;
  do {
    value /= 1024;
    unit++;
  } while (value >= 1024 && unit < units.length - 1);
  return `${value.toFixed(value >= 100 ? 0 : 1)} ${units[unit]}`;
}
