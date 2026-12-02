import { describe, expect, it } from "vitest";
import type { OsmFeature } from "osm-api";
import { AppDataTree } from "./app-data-tree.svelte.js";

const feature = (id: number, name: string): OsmFeature =>
  ({
    type: "node",
    id,
    lat: 0,
    lon: 0,
    tags: { name },
    version: 1,
    changeset: 1,
    timestamp: "",
    uid: 1,
    user: "",
  }) as OsmFeature;

describe("AppDataTree pending OSM changes", () => {
  it("replays changed features on ancestors and descendants", () => {
    const parent = feature(1, "Parent");
    const child = feature(2, "Child");
    const tree = new AppDataTree({ feature: { type: "geographic", name: "World" } });
    tree.integrateElementsIntoTree({
      area: parent,
      "area/route": child,
    });

    tree.applyFeatureChange("area", { ...parent, tags: { name: "Edited parent" } });
    tree.applyFeatureChange("area/route", { ...child, tags: { name: "Edited child" } });

    expect(tree.getReactiveNode("area")?.feature).toMatchObject({ tags: { name: "Edited parent" } });
    expect(tree.getReactiveNode("area/route")?.feature).toMatchObject({ tags: { name: "Edited child" } });
  });

  it("removes persisted deletions and their descendants", () => {
    const tree = new AppDataTree({ feature: { type: "geographic", name: "World" } });
    tree.integrateElementsIntoTree({
      area: feature(1, "Area"),
      "area/route": feature(2, "Route"),
    });

    tree.applyFeatureChange("area", undefined);

    expect(tree.root.children?.area).toBeUndefined();
    expect(tree.getReactiveNode("area")).toBeUndefined();
    expect(tree.getReactiveNode("area/route")).toBeUndefined();
  });
});
