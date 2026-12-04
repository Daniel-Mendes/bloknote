import type { DataJSON } from "@bloknote/climbing-data-gen";
import { getWaysForNode, type OsmNode, type OsmWay } from "osm-api";
import { featureToTypeOSM } from "@bloknote/osm-climbing";
import type { DataTree } from "#lib/types.js";
import { getRouteWays } from "#lib/data/route-ways.svelte.js";
import { mergeSubtreeElements, type WayDiagnosticsContext } from "./diagnostics.js";

/** How many nodes are probed for their containing ways at the same time: be gentle with the OSM API */
const NODE_PROBES_IN_PARALLEL = 8;

const waysForNodeCache = new Map<number, Promise<OsmWay[]>>();

/** Route ways of OSM containing the given node, memoized per node */
function routeWaysForNode(nodeId: number): Promise<OsmWay[]> {
  let request = waysForNodeCache.get(nodeId);
  if (!request) {
    request = getWaysForNode(nodeId)
      .then((ways) => ways.filter((way) => featureToTypeOSM(way) === "route"))
      .catch(() => {
        // Offline or API error: forget the failure so a later scan can retry
        waysForNodeCache.delete(nodeId);
        return [] as OsmWay[];
      });
    waysForNodeCache.set(nodeId, request);
  }
  return request;
}

/**
 * Gathers the live OSM API data used by the route-way diagnostics (issue #392): which climbing
 * route ways contain the route nodes of the subtree, and the tagged nodes of the route ways of the
 * subtree. Everything resolves to empty maps offline, where these diagnostics are simply not shown.
 */
export async function collectWayDiagnosticsContext(
  root: DataTree,
  rootSlug: string,
  dbElements: Record<string, DataJSON>,
  getReactiveNode: (slug: string) => DataTree | undefined,
): Promise<WayDiagnosticsContext> {
  const routeNodeIds: number[] = [];
  const routeWayIds: number[] = [];
  for (const feature of mergeSubtreeElements(root, rootSlug, dbElements, getReactiveNode).values()) {
    if (feature.id <= 0 || featureToTypeOSM(feature) !== "route") continue;
    if (feature.type === "node") routeNodeIds.push(feature.id);
    else if (feature.type === "way") routeWayIds.push(feature.id);
  }

  const routeWaysByNodeId = new Map<number, OsmWay[]>();
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(NODE_PROBES_IN_PARALLEL, routeNodeIds.length) }, async () => {
      while (next < routeNodeIds.length) {
        const nodeId = routeNodeIds[next++]!;
        const ways = await routeWaysForNode(nodeId);
        if (ways.length > 0) routeWaysByNodeId.set(nodeId, ways);
      }
    }),
  );

  const nodesByWayId = new Map<number, OsmNode[]>();
  for (const geometry of await getRouteWays(routeWayIds)) nodesByWayId.set(geometry.way.id, geometry.nodes);
  return { routeWaysByNodeId, nodesByWayId };
}
