import { describe, expect, it } from "vitest";
import type { OsmFeature, OsmNode, OsmRelation } from "osm-api";
import type { DataTree } from "#lib/types.js";
import { createdRelationIsRecoverable, featureHasPosition } from "./created-relations.js";

function makeNode(id: number, lat = 48.4, lon = 2.6, tags: Record<string, string> = {}): OsmNode {
  return { type: "node", id, version: 1, lat, lon, tags, changeset: 0, timestamp: "-1", user: "", uid: -1 };
}

function makeRelation(id: number, members: OsmRelation["members"], tags: Record<string, string> = {}): OsmRelation {
  return { type: "relation", id, version: 1, members, tags, changeset: 0, timestamp: "-1", user: "", uid: -1 };
}

function member(type: OsmRelation["members"][number]["type"], ref: number): OsmRelation["members"][number] {
  return { type, ref, role: "" };
}

function makeTree(feature: OsmFeature, children?: Record<string, DataTree>): DataTree {
  return children ? { feature, children } : { feature };
}

/** The region node the slugs hang on, like the reactive tree provides */
const REGION = makeTree({ type: "geographic", kind: "geographic", name: "Region", name_id: 1 } as never);

function getNode(slugs: Record<string, DataTree>) {
  return (slug: string) => slugs[slug];
}

function getCreatedFeature(features: OsmFeature[]) {
  return (type: OsmRelation["members"][number]["type"], id: number) =>
    features.find((feature) => feature.type === type && feature.id === id);
}

describe("createdRelationIsRecoverable (issue #561)", () => {
  const placedRoute = makeNode(-10);
  const emptySector = makeRelation(-20, [], { sport: "climbing", climbing: "area", name: "Empty" });
  const emptyMember = member("relation", -20);
  const routeMember = member("node", -10);

  it("blocks an empty relation placed directly in a region", () => {
    expect(
      createdRelationIsRecoverable(
        "region/empty",
        getNode({ region: REGION, "region/empty": makeTree(emptySector) }),
        getCreatedFeature([]),
      ),
    ).toBe(false);
  });

  it("allows an empty relation inside a new relation that holds a placed route", () => {
    const sector = makeTree(makeRelation(-30, [routeMember, emptyMember], { climbing: "area" }));
    expect(
      createdRelationIsRecoverable(
        "region/sector/empty",
        getNode({ region: REGION, "region/sector": sector, "region/sector/empty": makeTree(emptySector) }),
        getCreatedFeature([placedRoute, emptySector]),
      ),
    ).toBe(true);
  });

  it("allows an empty relation nested in a new relation inside an existing relation", () => {
    const crag = makeTree(makeRelation(5, [member("relation", -30)], { climbing: "crag" }));
    const sector = makeTree(makeRelation(-30, [emptyMember], { climbing: "area" }));
    expect(
      createdRelationIsRecoverable(
        "region/crag/sector/empty",
        getNode({
          region: REGION,
          "region/crag": crag,
          "region/crag/sector": sector,
          "region/crag/sector/empty": makeTree(emptySector),
        }),
        getCreatedFeature([emptySector]),
      ),
    ).toBe(true);
  });

  it("blocks a new relation chain rooted in a region whose children all lack a position", () => {
    const sector = makeTree(makeRelation(-30, [emptyMember], { climbing: "area" }));
    expect(
      createdRelationIsRecoverable(
        "region/sector/empty",
        getNode({ region: REGION, "region/sector": sector, "region/sector/empty": makeTree(emptySector) }),
        getCreatedFeature([emptySector]),
      ),
    ).toBe(false);
  });

  it("keeps relations submittable when the parent chain cannot be verified", () => {
    expect(createdRelationIsRecoverable("region/sector/empty", getNode({}), getCreatedFeature([]))).toBe(true);
  });

  it("allows a relation whose chain hangs on an unplaced way parent when it holds a placed child", () => {
    // A way does not reference the relation as a member, so the relation is a rebuild root
    const way = makeTree({ type: "way", id: 7, version: 1, nodes: [1, 2] } as OsmFeature);
    const sector = makeTree(makeRelation(-30, [routeMember], { climbing: "area" }));
    expect(
      createdRelationIsRecoverable(
        "region/way/sector",
        getNode({ region: REGION, "region/way": way, "region/way/sector": sector }),
        getCreatedFeature([placedRoute]),
      ),
    ).toBe(true);
  });
});

describe("featureHasPosition", () => {
  it("rejects unplaced nodes at (0, 0)", () => {
    expect(featureHasPosition(makeNode(-1, 0, 0), getCreatedFeature([]))).toBe(false);
    expect(featureHasPosition(makeNode(-1), getCreatedFeature([]))).toBe(true);
  });

  it("accepts ways carrying nodes, geometry or a center", () => {
    expect(featureHasPosition({ type: "way", id: 1, version: 1, nodes: [1] } as OsmFeature, getCreatedFeature([]))).toBe(
      true,
    );
    expect(featureHasPosition({ type: "way", id: 1, version: 1 } as OsmFeature, getCreatedFeature([]))).toBe(false);
  });

  it("resolves created members recursively and stops at cycles", () => {
    const a = makeRelation(-1, [member("relation", -2)], {});
    const b = makeRelation(-2, [member("relation", -1)], {});
    const resolve = getCreatedFeature([a, b]);
    expect(featureHasPosition(a, resolve)).toBe(false);

    const route = makeNode(-3);
    const withRoute = makeRelation(-1, [member("relation", -2), member("node", -3)], {});
    expect(featureHasPosition(withRoute, getCreatedFeature([withRoute, b, route]))).toBe(true);
  });

  it("treats existing (positive id) members as placed", () => {
    expect(featureHasPosition(makeRelation(-1, [member("node", 42)], {}), getCreatedFeature([]))).toBe(true);
  });
});
