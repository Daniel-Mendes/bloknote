import { describe, expect, it } from "vitest";
import type { OsmFeature } from "osm-api";
import { computeSectorStats } from "./sector-stats.js";

function route(id: number, tags: Record<string, string>): OsmFeature {
  return { type: "node", id, lat: 0, lon: 0, tags } as OsmFeature;
}

describe("computeSectorStats", () => {
  it("computes route/boulder/ice category counts and sport/trad/unknown splits", () => {
    const features: OsmFeature[] = [
      route(1, { sport: "climbing", climbing: "route_bottom", "climbing:sport": "yes", "climbing:grade:french": "7a" }),
      route(2, { sport: "climbing", climbing: "route_bottom", "climbing:trad": "yes", "climbing:grade:french": "6a" }),
      route(3, { sport: "climbing", climbing: "route_bottom", "climbing:mixed": "yes", "climbing:grade:french": "6a" }),
      route(4, { sport: "climbing", climbing: "route_bottom", "climbing:grade:french": "6a" }),
      route(5, { sport: "climbing", climbing: "boulder", "climbing:grade:fb": "6A" }),
      route(6, { sport: "climbing", climbing: "route_bottom", "climbing:ice": "yes", "climbing:grade:ice": "WI4" }),
      route(7, { sport: "climbing", climbing: "route_bottom", name: "Project" }),
    ];

    const stats = computeSectorStats(features);
    expect(stats.total).toBe(7);
    expect(stats.ungraded).toBe(1);
    expect(stats.categories).toEqual({ route: 4, boulder: 1, ice: 2, other: 0 });
    expect(stats.typeDistribution.map((t) => [t.style, t.count])).toEqual([
      ["sport", 1],
      ["trad", 1],
      ["mixed", 1],
      ["unknown", 2],
      ["boulder", 1],
      ["ice", 1],
    ]);
  });

  it("classifies mixed (M-graded) routes as the mixed style", () => {
    const features: OsmFeature[] = [
      route(1, { sport: "climbing", climbing: "route_bottom", "climbing:mixed": "yes", "climbing:grade:mixed": "M2" }),
      route(2, {
        sport: "climbing",
        climbing: "route_bottom",
        "climbing:trad": "yes",
        "climbing:mixed": "yes",
        "climbing:grade:french": "6a",
      }),
    ];
    const stats = computeSectorStats(features);
    expect(stats.categories.ice).toBe(2);
    expect(stats.typeDistribution.map((t) => [t.style, t.count])).toEqual([["mixed", 2]]);
  });
});
