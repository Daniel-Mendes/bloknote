import { describe, expect, it } from "vitest";
import type { LogbookTickDatum } from "./logbook-stats.js";
import {
  calendarDays,
  distanceStats,
  gradeProgression,
  longestStreak,
  weekdayCounts,
} from "./logbook-stats.js";
import { matchesLogbookFilter, parseLogbookFilter, serializeLogbookFilter } from "./logbook-filter.js";

function datum(id: number, date: string, options: Partial<LogbookTickDatum> = {}): LogbookTickDatum {
  return {
    id: String(id),
    tick: { subject: { type: "node", id }, climbedAt: `${date}T12:00:00Z` },
    ...options,
  };
}

describe("logbook stats", () => {
  it("computes calendar days and weekday counts", () => {
    const data = [datum(1, "2026-12-01"), datum(2, "2026-12-01"), datum(3, "2026-12-02")];
    const calendar = calendarDays(data, new Date("2026-12-02T00:00:00Z"));
    expect(calendar).toHaveLength(365);
    expect(calendar.at(-1)).toMatchObject({ key: "2026-12-02", count: 1 });
    expect(weekdayCounts(data)[1]?.count).toBe(2);
  });

  it("counts distance for sends and unique routes without lengths", () => {
    const data = [
      datum(1, "2026-01-01", { length: 20 }),
      datum(1, "2026-01-02"),
      datum(1, "2026-01-03"),
      datum(2, "2026-01-04", { tick: { subject: { type: "node", id: 2 }, climbedAt: "2026-01-04", outcome: "attempt" } }),
    ];
    expect(distanceStats(data)).toEqual({ meters: 20, missingRoutes: 1 });
  });

  it("finds the longest consecutive climbing streak", () => {
    expect(longestStreak([datum(1, "2026-01-01"), datum(2, "2026-01-02"), datum(3, "2026-01-04")])).toBe(2);
  });

  it("keeps the maximum grade per period and style", () => {
    const data = [
      datum(1, "2026-01-01", { grade: { scale: "French", v: "6a" }, gradeRef: 300, routeStyle: "sport" }),
      datum(2, "2026-01-20", { grade: { scale: "French", v: "6b" }, gradeRef: 320, routeStyle: "sport" }),
    ];
    expect(gradeProgression(data, "month").points).toEqual([
      { period: "2026-01", style: "sport", reference: 320, grade: "6b" },
    ]);
  });
});

describe("logbook filters", () => {
  it("round-trips filters and matches dates, grades, and styles", () => {
    const filter = { kind: "period", value: "2026-01", style: "sport" } as const;
    expect(parseLogbookFilter(serializeLogbookFilter(filter))).toEqual(filter);
    expect(
      matchesLogbookFilter(
        datum(1, "2026-01-10").tick,
        { grade: { scale: "French", v: "6a" }, gradeRef: 300, style: "sport" },
        filter,
      ),
    ).toBe(true);
  });
});
