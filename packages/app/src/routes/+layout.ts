// since there's no dynamic data here, we can prerender
// it so that it gets served as a static asset in production
export const prerender = true;

import { error } from "@sveltejs/kit";
import { dataClient } from "#lib/data/network/data-client.js";
import { dataTreeFromJsonRecord } from "#lib/data/parse/data.js";
import { getParentSlugs } from "#lib/helpers/slug.js";
import { osmIndexFile, parseOsmPathSegment } from "@bloknote/common";
import { building } from "$app/env";
import { loadLocale } from "wuchale/load-utils";
import { loadRegionNames } from "#lib/data/region-names.js";
import "../locales/main.loader.svelte.js";
import type { DataJSONRecord, DataTree } from "#lib/types.js";
import type { DataJSON } from "@bloknote/common";
import type { LayoutLoad } from "./$types";

export interface LayoutLoadType {
  /** The world slug, empty outside of the world pages (issue #497) */
  slug: string;
  currentItem: DataTree;
  additionalData: DataJSONRecord;
}

/** The tree the shell stands on when not on a world page (issue #497) */
const worldRoot: DataTree = {
  feature: { type: "geographic", name: "World" },
  children: {},
  childrenFetched: true,
};

// The pages are prerendered in English, the language of the user is loaded once hydrated
export const load: LayoutLoad<LayoutLoadType> = async ({ fetch, url, route, params }) => {
  await Promise.all([loadLocale("en"), loadRegionNames("en")]);

  if (route.id !== "/world/[...slug]") {
    // The shell pages outside of the map stand on the world root (issue #497)
    return { slug: "", currentItem: worldRoot, additionalData: {} };
  }
  const pathSlug = params.slug ?? "";
  const id = building ? null : url.searchParams.get("id");
  const slug = (await getSlugFromId(id, url, fetch)) ?? pathSlug;
  const data = await worldData(slug, fetch);
  return { ...data, slug };
};

/**
 * The world data loading of the map pages, moved from world/[...slug]/+layout.ts when the shell
 * moved into the root layout (issue #497)
 */
async function worldData(
  slug: string,
  ssrFetch: typeof globalThis.fetch,
): Promise<{ currentItem: DataTree; additionalData: DataJSONRecord }> {
  const slugs = getParentSlugs(slug);
  // Pass SvelteKit's fetch to the dataClient for SSR compatibility
  const fetch = ssrFetch;

  // Start all fetching at the same time
  const promises = {
    self: fetchData(slug),
    children: fetchChildren(slug),
    parents: getParents(slugs),
  };

  const self = await promises.self;
  if (!self) {
    return error(404, `Could not find item ${slug}`);
  }

  const result: { currentItem: DataTree; additionalData: DataJSONRecord } = {
    currentItem: {
      feature: self,
    },
    additionalData: await promises.parents,
  };

  const children = await promises.children;
  if (children) {
    result.currentItem.children = dataTreeFromJsonRecord(children);
    result.currentItem.childrenFetched = true;
  }

  return result;

  async function getParents(breadcrumbSlugs: string[]): Promise<DataJSONRecord> {
    const entries = await Promise.all(
      breadcrumbSlugs.map(async (slug) => [slug, await fetchData(slug)] as const),
    );
    return Object.fromEntries(entries.filter((entry): entry is [string, DataJSON] => entry[1] !== undefined));
  }

  async function fetchChildren(slug: string): Promise<DataJSONRecord | undefined> {
    try {
      // Pass SvelteKit's fetch to the dataClient for SSR compatibility
      return await dataClient.getChildren(slug, fetch);
    } catch (e) {
      console.log(`Failed to fetch children for slug: ${slug}`, e);
      return undefined;
    }
  }

  async function fetchData(slug: string): Promise<DataJSON | undefined> {
    try {
      // Pass SvelteKit's fetch to the dataClient for SSR compatibility
      return await dataClient.getNode(slug, fetch);
    } catch {
      console.warn(`Failed to fetch data for slug: ${slug}`);
      return undefined;
    }
  }
}

async function getSlugFromId(
  id: string | null,
  url: URL,
  fetch: typeof globalThis.fetch,
): Promise<string | undefined> {
  if (!id) return undefined;
  const localSlug = dataClient.getLocalSlugByOsmId(id);
  if (localSlug) return localSlug;

  const osm = parseOsmPathSegment(id);
  if (!osm) return undefined;
  // The api base is the part of the url before the /world prefix (resolve() is relative in loads)
  const origin = url.pathname.indexOf("/world/");
  const base = origin === -1 ? "" : url.pathname.slice(0, origin);
  const response = await fetch(`${url.origin}${base}/api/${osmIndexFile(osm.type, osm.id)}`);
  if (!response.ok) return undefined;
  const index: Record<string, string> = await response.json();
  // Route parts (bottom/top points, split via ferrata segments) are not indexed at all: an OSM
  // id never resolves to a part, they are shown by the OSM data of their parent route page.
  return index[osm.id];
}

