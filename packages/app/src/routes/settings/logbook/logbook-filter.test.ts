import { describe, expect, it } from "vitest";
import { matchesLogbookFilter, type LogbookFilter } from "./logbook-filter.js";
import type { TickRecord } from "@bloknote/common";

const tick: TickRecord = { climbedAt: "2026-06-15T10:00:00Z" } as TickRecord;

const meta = {
  grade: { scale: "fb", v: "7a" } as never,
  gradeRef: 500,
  style: "sport",
  coordinates: { lat: 45, lon: 5 },
};

describe("matchesLogbookFilter", () => {
  it("matches a grade, optionally restricted to a route style", () => {
    const filter: LogbookFilter = { kind: "grade", value: "fb:7a", style: "sport" };
    expect(matchesLogbookFilter(tick, meta, filter)).toBe(true);
    expect(matchesLogbookFilter(tick, { ...meta, style: "trad" }, filter)).toBe(false);
  });

  it("matches a date range", () => {
    const filter: LogbookFilter = { kind: "range", value: "2026-06-01/2026-06-30" };
    expect(matchesLogbookFilter(tick, meta, filter)).toBe(true);
    expect(
      matchesLogbookFilter({ ...tick, climbedAt: "2026-07-01T10:00:00Z" } as TickRecord, meta, filter),
    ).toBe(false);
  });

  it("matches coordinates inside the selected map area", () => {
    const filter: LogbookFilter = { kind: "area", value: "4,44,6,46" };
    expect(matchesLogbookFilter(tick, meta, filter)).toBe(true);
    expect(matchesLogbookFilter(tick, { ...meta, coordinates: { lat: 47, lon: 5 } }, filter)).toBe(false);
    expect(matchesLogbookFilter(tick, { ...meta, coordinates: undefined }, filter)).toBe(false);
  });
});
