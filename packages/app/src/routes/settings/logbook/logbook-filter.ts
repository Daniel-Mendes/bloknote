import type { TickRecord } from "@bloknote/common";
import type { Grade } from "#lib/types.js";

export type LogbookFilterKind =
  | "grade"
  | "period"
  | "weekday"
  | "ascent"
  | "style"
  | "day"
  | "range"
  | "area";

/** Order of the ticks list; "length" is opened by clicking the climbed-distance stat (issue #398) */
export type LogbookSortMode = "places" | "recent" | "name" | "grade" | "length";
export interface LogbookFilter {
  kind: LogbookFilterKind;
  value: string;
  style?: string;
}

export interface TickChartMeta {
  grade?: Grade;
  gradeRef?: number;
  style?: string;
  coordinates?: { lat: number; lon: number };
}

const kinds = new Set<LogbookFilterKind>([
  "grade",
  "period",
  "weekday",
  "ascent",
  "style",
  "day",
  "range",
  "area",
]);

export function gradeKey(grade: Grade): string {
  return `${grade.scale}:${grade.v}`;
}

export function tickStyle(tick: TickRecord): string {
  return tick.outcome === "attempt"
    ? (tick.attemptStyle ?? "hangdog")
    : (tick.sendStyle ?? "redpoint");
}

export function serializeLogbookFilter(filter: LogbookFilter | undefined): string {
  return filter ? [filter.kind, filter.value, filter.style ?? ""].join("|") : "";
}

export function parseLogbookFilter(value: string | null): LogbookFilter | undefined {
  if (!value || value.length > 200) return;
  const [kind, selected, style] = value.split("|");
  if (!kinds.has(kind as LogbookFilterKind) || !selected) return;
  return { kind: kind as LogbookFilterKind, value: selected, ...(style ? { style } : {}) };
}

export function toggleLogbookFilter(
  current: LogbookFilter | undefined,
  next: LogbookFilter,
): LogbookFilter | undefined {
  return serializeLogbookFilter(current) === serializeLogbookFilter(next) ? undefined : next;
}

export function matchesLogbookFilter(
  tick: TickRecord,
  meta: TickChartMeta,
  filter: LogbookFilter | undefined,
): boolean {
  if (!filter) return true;
  const date = tick.climbedAt?.slice(0, 10);
  switch (filter.kind) {
    case "grade":
      return (
        !!meta.grade &&
        gradeKey(meta.grade) === filter.value &&
        (!filter.style || (meta.style ?? "unknown") === filter.style)
      );
    case "period": {
      const period = filter.value.length === 4 ? date?.slice(0, 4) : date?.slice(0, 7);
      return period === filter.value && (!filter.style || (meta.style ?? "unknown") === filter.style);
    }
    case "weekday":
      return date !== undefined && String((new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7) === filter.value;
    case "ascent":
      return tickStyle(tick) === filter.value;
    case "style":
      return (meta.style ?? "unknown") === filter.value;
    case "day":
      return date === filter.value;
    case "range": {
      const [start = "", end = ""] = filter.value.split("/");
      return date !== undefined && date >= start && date <= end;
    }
    case "area": {
      const coordinates = meta.coordinates;
      if (!coordinates) return false;
      const [minLon = 0, minLat = 0, maxLon = 0, maxLat = 0] = filter.value.split(",").map(Number);
      return (
        coordinates.lon >= minLon &&
        coordinates.lon <= maxLon &&
        coordinates.lat >= minLat &&
        coordinates.lat <= maxLat
      );
    }
  }
}

export function logbookFilterLabel(filter: LogbookFilter): string {
  if (filter.kind === "grade") {
    return filter.style ? `${filter.style}: ${filter.value.replace(":", " · ")}` : filter.value.replace(":", " · ");
  }
  if (filter.kind === "period") return filter.style ? `${filter.value} · ${filter.style}` : filter.value;
  if (filter.kind === "range") return filter.value.replace("/", " → ");
  if (filter.kind === "area") return "Map selection";
  if (filter.kind === "weekday") {
    return ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][
      Number(filter.value)
    ]!;
  }
  return filter.value.replaceAll("_", " ");
}
