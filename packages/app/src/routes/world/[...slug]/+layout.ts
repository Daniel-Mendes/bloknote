import type { DataJSONRecord, DataTree } from "#lib/types.js";
import type { DataJSON } from "@bloknote/common";
import type { LayoutLoad } from "./$types";
import { error } from "@sveltejs/kit";
import { dataClient } from "#lib/data/network/data-client.js";
import { dataTreeFromJsonRecord } from "#lib/data/parse/data.js";
import { getParentSlugs, getParentSlug } from "#lib/helpers/slug.js";
import { osmIndexFile, parseOsmPathSegment } from "@bloknote/common";
import { resolve } from "$app/paths";
import { building } from "$app/env";

export interface LayoutLoadType {
  slug: string;
  currentItem: DataTree;
  additionalData: DataJSONRecord;
  // We can't return this here as during ssr, the promise would be awaited, and we would create big html files.
  // So we fetch it in the component instead.
  // parentChildren: Promise<DataJSONRecord>;
}

export const load: LayoutLoad<LayoutLoadType> = async ({ params, fetch, url }) => {
  const pathSlug = params.slug ?? "";
  const id = building ? null : url.searchParams.get("id");
  const slug = (await getSlugFromId(id)) ?? pathSlug;
  const slugs = getParentSlugs(slug);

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

  const result: LayoutLoadType = {
    slug,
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

  async function getSlugFromId(id: string | null): Promise<string | undefined> {
    if (!id) return undefined;
    const localSlug = dataClient.getLocalSlugByOsmId(id);
    if (localSlug) return localSlug;

    const osm = parseOsmPathSegment(id);
    if (!osm) return undefined;
    const base = resolve("/").replace(/\/$/, "");
    const response = await fetch(`${base}/api/${osmIndexFile(osm.type, osm.id)}`);
    if (!response.ok) return undefined;
    const index: Record<string, string> = await response.json();
    let slug: string | undefined = index[osm.id];
    // Route parts (bottom/top points, split via ferrata segments) carry no page of their own:
    // their osm-index path has no data, so fall back to the nearest ancestor page, the parent route
    while (slug && !(await dataExists(slug))) {
      const parent = getParentSlug(slug);
      if (!parent) break;
      slug = parent;
    }
    return slug;
  }

  /** Quiet existence check: unlike fetchData, it does not log a warning for missing parts */
  async function dataExists(slug: string): Promise<boolean> {
    try {
      return (await dataClient.getNode(slug, fetch)) !== undefined;
    } catch {
      return false;
    }
  }
};
