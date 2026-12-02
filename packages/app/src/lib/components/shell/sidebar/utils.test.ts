import { describe, expect, it } from "vitest";
import type { DataTree } from "#lib/types.js";
import { sortChildren } from "./utils.js";

describe("sortChildren", () => {
  it("does not repeat a route way's endpoint nodes in navigation", () => {
    const item = {
      feature: { type: "way", id: 10, nodes: [1, 2], tags: { climbing: "route", name: "The Line" } },
      children: {
        bottom: {
          feature: { type: "node", id: 1, lat: 45, lon: 5, tags: { climbing: "route_bottom", name: "The Line" } },
        },
        top: {
          feature: { type: "node", id: 2, lat: 45.001, lon: 5.001, tags: { climbing: "route_top", name: "The Line" } },
        },
      },
    } as unknown as DataTree;

    expect(sortChildren(item)?.route).toEqual([]);
  });
});
