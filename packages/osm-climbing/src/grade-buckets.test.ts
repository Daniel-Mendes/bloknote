import { describe, expect, it } from "vitest";
import { bucketizeGradeDistribution } from "./grade-buckets.js";

function dist(counts: Record<string, number>) {
  return Object.entries(counts).map(([grade, total]) => ({ grade, total }));
}

describe("bucketizeGradeDistribution", () => {
  it("shows every grade on its own when they fit, keeping empty middle buckets", () => {
    const groups = bucketizeGradeDistribution(dist({ "5.9": 3, "5.10": 0, "5.11": 4, "5.12": 2 }), 6);
    expect(groups.map((g) => [g.label, g.total])).toEqual([
      ["5.9", 3],
      ["5.10", 0],
      ["5.11", 4],
      ["5.12", 2],
    ]);
  });

  it("trims the empty buckets on the sides", () => {
    const groups = bucketizeGradeDistribution(dist({ "5.8": 0, "5.9": 0, "5.10": 4, "5.11": 2, "5.12": 0 }), 6);
    expect(groups.map((g) => g.label)).toEqual(["5.10", "5.11"]);
  });

  it("merges the tails into open-ended buckets around the densest window (issue #299)", () => {
    const groups = bucketizeGradeDistribution(
      dist({ "5.6": 1, "5.7": 0, "5.8": 2, "5.9": 5, "5.10": 8, "5.11": 9, "5.12": 4, "5.13": 2, "5.14": 1, "5.15": 0 }),
      6,
    );
    expect(groups.map((g) => [g.label, g.total])).toEqual([
      ["<5.8", 3],
      ["5.9", 5],
      ["5.10", 8],
      ["5.11", 9],
      ["5.12", 4],
      [">5.13", 3],
    ]);
  });

  it("keeps every climb when merging, and clamps very small widths to 3 buckets", () => {
    const buckets = dist({ "5.9": 3, "5.10": 4, "5.11": 5, "5.12": 6 });
    const groups = bucketizeGradeDistribution(buckets, 2);
    expect(groups.map((g) => [g.label, g.total])).toEqual([
      ["<5.11", 12],
      ["5.12", 6],
    ]);
  });

  it("returns no groups for an empty distribution", () => {
    expect(bucketizeGradeDistribution([], 6)).toEqual([]);
    expect(bucketizeGradeDistribution(dist({ "5.9": 0, "5.10": 0 }), 6)).toEqual([]);
  });
});
