import type { OsmFeature, OsmRelation } from "osm-api";
import type { DataTree } from "#lib/types.js";
import { getParentSlug } from "#lib/helpers/slug.js";

/**
 * Whether a created relation will be recovered by the static data rebuild even without members
 * (issue #561). A relation recovered through the member walk of a relation that already exists in
 * OSM needs no position of its own: the rebuild walks the members of every existing relation. Only
 * the top of a chain of new relations — which becomes a root placed directly in a region, or
 * inside a way that does not reference it — needs a child giving it a representative position.
 */
export function createdRelationIsRecoverable(
  slug: string,
  getNode: (slug: string) => DataTree | undefined,
  getCreatedFeature: (type: OsmRelation["members"][number]["type"], id: number) => OsmFeature | undefined,
): boolean {
  // The walk starts at the relation itself: it is the chain top when its parent is not a relation
  let currentSlug: string | undefined = slug;
  /** The topmost new relation of the chain found so far: it becomes a rebuild root */
  let top: DataTree | undefined;
  while (currentSlug) {
    const node = getNode(currentSlug);
    // The chain cannot be verified (the feature is not loaded): keep the relation submittable
    if (!node) return true;
    const feature = node.feature;
    // A region, way or node does not reference the chain: `top` is the rebuild root
    if (feature.type !== "relation") break;
    // The chain hangs on data that already exists in OSM: the rebuild recovers every member
    if (feature.id > 0) return true;
    top = node;
    currentSlug = getParentSlug(currentSlug);
  }
  return top !== undefined && featureHasPosition(top.feature as OsmFeature, getCreatedFeature);
}

/** True when the feature can give a parent relation a representative position */
export function featureHasPosition(
  feature: OsmFeature,
  getCreatedFeature: (type: OsmRelation["members"][number]["type"], id: number) => OsmFeature | undefined,
  visited: Set<string> = new Set(),
): boolean {
  // Local features carry the same optional geometry fields the static API adds (center, geometry)
  const withGeometry = feature as OsmFeature & {
    center?: { lat: number; lon: number };
    geometry?: unknown[];
  };
  if (feature.type === "node") return feature.lat !== 0 || feature.lon !== 0;
  if (feature.type === "way") {
    return (
      (withGeometry.geometry?.length ?? 0) > 0 ||
      withGeometry.center !== undefined ||
      (feature.nodes?.length ?? 0) > 0
    );
  }
  if (feature.type !== "relation") return false;
  const key = `r${feature.id}`;
  if (visited.has(key)) return false;
  visited.add(key);
  return feature.members.some((member) => {
    // An existing OSM feature already sits in the data with its own position
    if (member.ref > 0) return true;
    const created = getCreatedFeature(member.type, member.ref);
    return created !== undefined && featureHasPosition(created, getCreatedFeature, visited);
  });
}
