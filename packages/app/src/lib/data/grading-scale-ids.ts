import {
  allScales,
  allViaFerrataScales,
  type AlpinismScaleId,
  type BoulderScaleId,
  type GradeType,
  type RouteScaleId,
  type ViaFerrataScaleId,
} from "@bloknote/holy-grade";
import { scaleIdToTag } from "@bloknote/osm-climbing";

/**
 * Grading scale identifiers and their defaults. Plain .ts on purpose: it is exported into UI
 * modules, and a `.svelte.ts` module would be processed by wuchale, which wraps values holding
 * translatable-looking literals ("French"...) in $derived — and exporting derived state from a
 * module fails to compile. Scale ids are identifiers, not user-facing text (issue #229).
 */

export type GradingScaleType = Extract<GradeType, "route" | "boulder" | "viaFerrata">;
export type PreferredScaleId = RouteScaleId | BoulderScaleId | ViaFerrataScaleId | AlpinismScaleId;

/** The fallback when no preferred scale is set and the location is unknown */
export const DEFAULT_SCALES: Record<GradingScaleType, PreferredScaleId> = {
  route: "French",
  boulder: "FB",
  viaFerrata: "Huesler",
};

/** The scales offered as bulk grade conversion targets */
export const CONVERTIBLE_SCALES = allScales.filter((scale) => scale.id !== "SAC" && !!scaleIdToTag(scale.id));

/**
 * The via ferrata scales offered in the UI. The SAC hiking scale stays a valid and recognized
 * OSM value (sac_scale), but it is a hiking scale, not a via ferrata one.
 */
export const UI_VIA_FERRATA_SCALES = allViaFerrataScales.filter((scale) => scale.id !== "SAC");
