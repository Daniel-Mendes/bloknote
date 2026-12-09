import { describe, expect, it } from "vitest";
import { featureToType } from "#lib/data/parse/data.js";
import { getParentSlug } from "#lib/helpers/slug.js";
import { scanAllDiagnostics } from "./all-diagnostics.js";
import { globalDiagnosticGroup } from "#lib/data/parse/diagnostics.js";
import type { DataJSON } from "@bloknote/common";
import type { OsmFeature } from "osm-api";

/** A fake of the sqlite Database holding the given elements, enough for scanAllDiagnostics */
function fakeDb(elements: Record<string, DataJSON>) {
  const rows = Object.entries(elements).map(([slug, feature]) => ({
    slug,
    parent_slug: getParentSlug(slug) ?? "",
    type: feature.type === "geographic" ? "geographic" : (featureToType(feature) ?? "other"),
    osm_ref: feature.type === "geographic" ? null : `${feature.type}-${feature.id}`,
    data: JSON.stringify(feature),
  }));
  return {
    prepare(_sql: string) {
      const visible = rows.filter((row) => row.type !== "geographic");
      let index = 0;
      return {
        bind() {},
        // sqlite-wasm semantics: step() moves to the next row and returns whether it exists
        step() {
          index++;
          return index <= visible.length;
        },
        get(column: number) {
          const row = visible[index - 1]!;
          return [row.slug, row.parent_slug, row.type, row.osm_ref][column];
        },
        finalize() {},
      };
    },
    selectValue(_sql: string, bind: (string | number)[]) {
      const data = elements[bind[0] as string];
      return data === undefined ? undefined : JSON.stringify(data);
    },
  };
}

function node(id: number, lat: number, lon: number, tags: Record<string, string>): OsmFeature {
  return { type: "node", id, lat, lon, tags, changeset: 1, timestamp: "2026-01-01T00:00:00Z", user: "test", uid: 1, version: 1 };
}

const cleanRoute = node(101, 43.81, 6.41, {
  name: "R1",
  sport: "climbing",
  climbing: "route",
  "climbing:sport": "yes",
  "climbing:grade:french": "7a",
});
/** The same route referenced by two sectors (issue #278) */
const multiSectorRoute = node(200, 43.9, 6.5, {
  name: "R2",
  sport: "climbing",
  climbing: "route",
  "climbing:sport": "yes",
  "climbing:grade:french": "6a",
});
const unnamedRoute = node(300, 43.82, 6.39, { climbing: "route" });
const routePart = node(400, 10.1, 10.2, { name: "R2 bottom", climbing: "route_bottom" });

const verdon = node(10, 43.8, 6.4, {
  name: "Verdon",
  sport: "climbing",
  climbing: "area",
  "climbing:grade:french:min": "7a",
});
const finale = node(20, 44.3, 8.3, { name: "Finale", sport: "climbing", climbing: "crag" });
const subArea = node(21, 44.31, 8.31, { name: "Sub", sport: "climbing", climbing: "area" });

const elements: Record<string, DataJSON> = {
  europe: { type: "geographic", name: "Europe" },
  "europe/france": { type: "geographic", name: "France" },
  "europe/france/verdon": verdon,
  "europe/france/verdon/r1": cleanRoute,
  "europe/france/verdon/r2": multiSectorRoute,
  "europe/france/verdon/r2/b1": routePart,
  "europe/france/verdon/r3": unnamedRoute,
  "europe/spain": { type: "geographic", name: "Spain" },
  "europe/spain/rodellar": node(30, 42.3, 0.3, { name: "Rodellar", sport: "climbing", climbing: "area" }),
  "europe/spain/rodellar/r2": multiSectorRoute,
  "europe/italy": { type: "geographic", name: "Italy" },
  "europe/italy/finale": finale,
  "europe/italy/finale/sub": subArea,
};

describe("scanAllDiagnostics", () => {
  it("streams the dataset and aggregates failures per diagnostic with grid points", async () => {
    const rows = Object.entries(elements)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([slug, feature]) => ({ slug, parentSlug: getParentSlug(slug) ?? "", feature }));
    const result = await scanAllDiagnostics(fakeDb(elements) as never, rows);

    expect(result.scanned).toBe(8); // every element but the geographic ones

    const byId = new Map(result.diagnostics.map((d) => [d.id, d]));
    // The two references of the same route (issue #278): one failure per occurrence, same grid cell
    expect(byId.get("duplicate:parents")?.count).toBe(2);
    expect(byId.get("duplicate:parents")?.points).toEqual([{ lat: 44, lon: 6.5, count: 2 }]);
    // The unnamed route: sport, name, style and grade missing
    expect(byId.get("missing:sport")?.count).toBe(1);
    expect(byId.get("missing:sport")?.severity).toBe("warning");
    expect(byId.get("missing:name")?.count).toBe(1);
    expect(byId.get("missing:grade")?.count).toBe(1);
    expect(byId.get("missing:climbing-style")?.count).toBe(1);
    // r2 (6a) is below the 7a min of Verdon (issue #467)
    expect(byId.get("grade-range")?.count).toBe(1);
    // The crag holding a sub-area
    expect(byId.get("crag:has-subareas")?.count).toBe(1);
    // The route part under its route (a climbing=route_bottom) must not be diagnosed: nothing
    // failed at its own coordinates
    expect(result.diagnostics.filter((d) => d.points.some((p) => p.lat === 10 && p.lon === 10))).toHaveLength(0);
    // Sorted by descending count
    expect(result.diagnostics[0]!.count).toBeGreaterThanOrEqual(result.diagnostics.at(-1)!.count);
  });

  it("groups the per-element grade-range and route-part diagnostics (issue #468)", () => {
    expect(
      globalDiagnosticGroup({
        id: "grade-range:climbing:grade:french:node-101",
        severity: "warning",
        title: 'Route "R1" is outside the climbing:grade:french:min',
        description: "...",
        tags: [],
      }).id,
    ).toBe("grade-range");
    expect(
      globalDiagnosticGroup({
        id: "duplicate:route-parts:some-route",
        severity: "warning",
        title: 'Route "Some route" has both a bottom and a top point',
        description: "...",
        tags: [],
      }).id,
    ).toBe("duplicate:route-parts");
    expect(
      globalDiagnosticGroup({ id: "missing:name", severity: "warning", title: "Missing name", description: "", tags: [] })
        .id,
    ).toBe("missing:name");
  });
});

