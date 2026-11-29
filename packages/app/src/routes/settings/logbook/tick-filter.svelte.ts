/**
 * The tick filter shared by the stats graphs and the ticks list (issue #277): clicking a bar or a
 * grade-system label on a graph filters the tick list, and the active filter shows up as a
 * dismissible chip in the top right of both sections.
 */
import { gradingScales } from "#lib/data/grading-scales.svelte.js";
import { convertGrade, getReference, getScale, type ScaleId } from "@bloknote/holy-grade";
import type { Grade } from "#lib/types.js";

/** The filter currently applied to the tick list, or undefined when everything is shown */
export const tickFilter = $state<{ value?: TickFilter }>({ value: undefined });

export interface TickFilter {
  /** Route style from the OSM data (sport, trad, boulder…) */
  style?: string;
  /** Sends or attempts only */
  outcome?: "send" | "attempt";
  /** Ascent style (redpoint, onsight, hangdog…) */
  ascentStyle?: string;
  /** Climbing month, "YYYY-MM" */
  month?: string;
  /** Climbing day, "YYYY-MM-DD" (heat map clicks, issue #300) */
  day?: string;
  /** Grade type of the scale (route, boulder, ice…) */
  gradeType?: string;
  /** Grade reference band [minRef, maxRef) of the clicked grade (e.g. all of 5.12) */
  minRef?: number;
  maxRef?: number;
  /** Display grade of the band, for the filter chip (e.g. "5.12") */
  gradeLabel?: string;
}

export function clearTickFilter() {
  tickFilter.value = undefined;
}

/** The parts of the filter worth describing in the chip, with a short label each */
export function describeTickFilter(filter: TickFilter | undefined): string[] {
  if (!filter) return [];
  const parts: string[] = [];
  if (filter.ascentStyle) parts.push(filter.ascentStyle);
  if (filter.outcome) parts.push(filter.outcome === "send" ? "sends" : "attempts");
  if (filter.style) parts.push(filter.style);
  if (filter.gradeType) parts.push(filter.gradeType);
  if (filter.gradeLabel) parts.push(filter.gradeLabel);
  if (filter.day) parts.push(filter.day);
  if (filter.month) parts.push(filter.month);
  return parts;
}

/**
 * Converts a grade to the single display scale of its discipline: the preferred scale, falling
 * back to the location-based and worldwide defaults (issue #188). Grades of disciplines without
 * a preference (ice, aid, danger) are kept as written. Shared with the ticks list so graph
 * clicks and list filtering compare the same reference values.
 */
export function displayGrade(grade: Grade): Grade {
  if (grade.scale === "unknown") return grade;
  const scale = getScale(grade.scale);
  if (!scale || (scale.gradeType !== "route" && scale.gradeType !== "boulder" && scale.gradeType !== "viaFerrata")) {
    return grade;
  }
  const targetId = gradingScales.effective(scale.gradeType);
  if (targetId === grade.scale) return grade;
  const target = getScale(targetId);
  const converted = target ? convertGrade(grade.v, scale, target) : undefined;
  return converted && target ? { v: converted, scale: target.id } : grade;
}

/** The reference and grade type of a tick's grade in the display scale */
export function displayedGradeRef(grade: Grade | undefined): { ref: number; gradeType: string } | undefined {
  if (!grade || grade.scale === "unknown") return undefined;
  const displayed = displayGrade(grade);
  if (displayed.scale === "unknown") return undefined;
  const scale = getScale(displayed.scale as ScaleId);
  if (!scale) return undefined;
  return { ref: getReference(displayed.v, scale) ?? 0, gradeType: scale.gradeType };
}

/**
 * Groups grade values into clickable bands: "5.12a" to "5.12" (YDS, French) so that clicking the
 * 5.12 bar filters 5.12a–5.12d, while boulder grades (uppercase letters) keep their exact value
 * (issue #277).
 */
export function gradeBand(grade: string): string {
  return grade.replace(/[a-d][+-]?$/, "");
}

/** True when the grade reference of a tick sits inside the filter's grade band */
export function refInBand(filter: TickFilter, gradeRef: number): boolean {
  return (
    (filter.minRef === undefined || gradeRef >= filter.minRef) &&
    (filter.maxRef === undefined || gradeRef < filter.maxRef)
  );
}

/** The ref band of the entries sharing a grade band: [lowest ref, highest ref + 1) */
export function bandRefs(entries: { grade: string; ref: number }[], grade: string): { minRef: number; maxRef: number } {
  const band = gradeBand(grade);
  const refs = entries.filter((entry) => gradeBand(entry.grade) === band).map((entry) => entry.ref);
  return { minRef: Math.min(...refs), maxRef: Math.max(...refs) + 1 };
}

/** Whether a tick passes the active filter, using its resolved OSM info (issue #277) */
export function matchesTickFilter(
  tick: { climbedAt?: string; outcome?: string; sendStyle?: string; attemptStyle?: string },
  info: { grade?: Grade; style?: string } | undefined,
): boolean {
  const filter = tickFilter.value;
  if (!filter) return true;
  if (filter.ascentStyle && (tick.sendStyle ?? tick.attemptStyle) !== filter.ascentStyle) return false;
  if (filter.outcome && (tick.outcome ?? "send") !== filter.outcome) return false;
  if (filter.month && !tick.climbedAt?.startsWith(filter.month)) return false;
  if (filter.day && tick.climbedAt?.slice(0, 10) !== filter.day) return false;
  if (filter.style && info?.style !== filter.style) return false;
  if (filter.gradeType !== undefined || filter.minRef !== undefined) {
    const displayed = displayedGradeRef(info?.grade);
    // Grades are not always available: the style of the route is the fallback (e.g. boulders)
    const styleFallback = filter.gradeType !== undefined && info?.style === filter.gradeType;
    if (!displayed) return styleFallback;
    if (filter.gradeType !== undefined && displayed.gradeType !== filter.gradeType && !styleFallback) return false;
    if (filter.minRef !== undefined && !refInBand(filter, displayed.ref)) return false;
  }
  return true;
}
