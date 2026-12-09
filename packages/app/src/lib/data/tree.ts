import { dataClient } from "#lib/data/network/data-client.js";
import type { AppState } from "#lib/data/app-state.js";
import type { DataTree } from "#lib/types.js";

/** Integrates the whole ancestor chain of `slug` into the app tree, reading the local dataset.
 * The app state is passed in: `getAppState()` can only be called during component initialisation,
 * and this runs from event handlers like the "Add to OSM" dialog save (issue #474) */
export async function ensureNodeInTree(slug: string, appState: AppState): Promise<DataTree | undefined> {
  const parts = slug.split("/");
  for (let i = 0; i < parts.length; i++) {
    const ancestorSlug = parts.slice(0, i + 1).join("/");
    if (appState.tree.getReactiveNode(ancestorSlug)) continue;
    const data = await dataClient.getNode(ancestorSlug);
    if (!data) return undefined;
    appState.tree.integrateNodeIntoTree(
      { feature: data, children: {} },
      ancestorSlug,
      i === 0 ? "" : parts.slice(0, i).join("/"),
    );
    if (!appState.tree.getReactiveNode(ancestorSlug)) return undefined;
  }
  return appState.tree.getReactiveNode(slug);
}
