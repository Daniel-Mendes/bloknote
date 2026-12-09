import { afterEach, describe, expect, it } from "vitest";
import type { OsmNode } from "osm-api";
import { movedWayNodes, moveWayNode } from "./route-ways.svelte.js";
import { OsmUser } from "./network/osm.svelte.js";

function makeWayNode(id: number, lat = 48.4, lon = 2.6): OsmNode {
  return { type: "node", id, version: 1, lat, lon, tags: {} } as OsmNode;
}

afterEach(() => {
  movedWayNodes.clear();
});

describe("moveWayNode (issue #375)", () => {
  it("records the first move of a way node as a pending OSM edit", () => {
    const osmUser = new OsmUser();
    const node = makeWayNode(42);
    moveWayNode(osmUser, node, { lat: 48.5, lon: 2.7 });

    const pending = movedWayNodes.get(42);
    expect(pending?.initial).toEqual(node);
    expect(pending?.final.lat).toBe(48.5);
    expect(pending?.final.lon).toBe(2.7);
    expect(osmUser.changes.get("way-node/n42")).toBeDefined();
  });

  it("merges follow-up moves of the same node, keeping the original as the diff base", () => {
    const osmUser = new OsmUser();
    const node = makeWayNode(42);
    moveWayNode(osmUser, node, { lat: 48.5, lon: 2.7 });
    moveWayNode(osmUser, node, { lat: 48.6, lon: 2.8 });

    const pending = movedWayNodes.get(42);
    expect(pending?.initial).toEqual(node);
    expect(pending?.final).toMatchObject({ lat: 48.6, lon: 2.8, version: 1 });
    // The whole drag session is a single pending edit
    expect(osmUser.changes.size).toBe(1);
  });
});