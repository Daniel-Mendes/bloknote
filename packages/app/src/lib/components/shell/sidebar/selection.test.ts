import { describe, expect, it } from "vitest";
import { computeRangeSelection, SidebarSelection } from "./selection.svelte.js";

describe("computeRangeSelection", () => {
  const ordered = ["a", "b", "c", "d", "e"];

  it("selects everything between anchor and target inclusive (forward and backward)", () => {
    expect(computeRangeSelection(ordered, "b", "d")).toEqual(["b", "c", "d"]);
    expect(computeRangeSelection(ordered, "d", "b")).toEqual(["b", "c", "d"]);
  });

  it("falls back to target only when anchor is missing or not visible", () => {
    expect(computeRangeSelection(ordered, undefined, "c")).toEqual(["c"]);
    expect(computeRangeSelection(ordered, "missing", "c")).toEqual(["c"]);
    expect(computeRangeSelection(ordered, "a", "unknown")).toEqual(["unknown"]);
  });
});

describe("SidebarSelection", () => {
  it("unselects the children when their parent is selected: they come with it (issue #442)", () => {
    const selection = new SidebarSelection(() => []);
    selection.toggle("world/europe/france/ceuse");
    selection.toggle("world/europe/france/ceuse/atlas");
    expect(selection.slugs).toEqual(["world/europe/france/ceuse"]);
  });

  it("ignores a child whose ancestor is already selected (issue #442)", () => {
    const selection = new SidebarSelection(() => []);
    selection.toggle("world/europe/france/ceuse");
    selection.toggle("world/europe/france/ceuse/atlas/route");
    expect(selection.slugs).toEqual(["world/europe/france/ceuse"]);
  });

  it("keeps siblings and unrelated items selected together (issue #442)", () => {
    const selection = new SidebarSelection(() => []);
    selection.toggle("world/europe/france/ceuse");
    selection.toggle("world/europe/spain/rodellar");
    selection.toggle("world/europe/italy/finale");
    expect(new Set(selection.slugs)).toEqual(
      new Set(["world/europe/france/ceuse", "world/europe/spain/rodellar", "world/europe/italy/finale"]),
    );
  });

  it("applies parent-wins to batch additions like the map lasso (issue #442)", () => {
    const selection = new SidebarSelection(() => []);
    selection.add([
      "world/europe/france/ceuse/atlas/route",
      "world/europe/spain/rodellar",
      "world/europe/france/ceuse",
      "world/europe/france/ceuse/atlas",
    ]);
    expect(new Set(selection.slugs)).toEqual(new Set(["world/europe/france/ceuse", "world/europe/spain/rodellar"]));
  });
});
