import type { OsmFeature } from "osm-api";
import { featureToTypeOSM, getGrade } from "./osm-tags.js";
import { extractRouteStyle, isTradRoute, ROUTE_STYLE_COLORS, ROUTE_STYLE_LABELS } from "./route-styles.js";
import { getScale } from "@bloknote/holy-grade";

export type StatStyleKey =
  | "sport"
  | "viaferrata"
  | "trad"
  | "mixed"
  | "unknown"
  | "boulder"
  | "ice"
  | "aid"
  | "dry"
  | "toprope"
  | "deepwater";

export const STAT_STYLE_LABELS: Record<StatStyleKey, string> = {
  sport: ROUTE_STYLE_LABELS.sport!,
  viaferrata: ROUTE_STYLE_LABELS.viaferrata!,
  trad: "Trad",
  mixed: ROUTE_STYLE_LABELS.mixed!,
  unknown: "Unknown style",
  boulder: ROUTE_STYLE_LABELS.boulder!,
  ice: ROUTE_STYLE_LABELS.ice!,
  aid: ROUTE_STYLE_LABELS.aid!,
  dry: ROUTE_STYLE_LABELS.dry!,
  toprope: ROUTE_STYLE_LABELS.toprope!,
  deepwater: ROUTE_STYLE_LABELS.deepwater!,
};

export const STAT_STYLE_COLORS: Record<StatStyleKey, string> = {
  sport: ROUTE_STYLE_COLORS.sport!,
  viaferrata: ROUTE_STYLE_COLORS.viaferrata!,
  trad: ROUTE_STYLE_COLORS.trad!,
  mixed: ROUTE_STYLE_COLORS.mixed!,
  unknown: ROUTE_STYLE_COLORS.other!,
  boulder: ROUTE_STYLE_COLORS.boulder!,
  ice: ROUTE_STYLE_COLORS.ice!,
  aid: ROUTE_STYLE_COLORS.aid!,
  dry: ROUTE_STYLE_COLORS.dry!,
  toprope: ROUTE_STYLE_COLORS.toprope!,
  deepwater: ROUTE_STYLE_COLORS.deepwater!,
};

export const STAT_STYLE_ORDER: StatStyleKey[] = [
  "sport",
  "viaferrata",
  "trad",
  "mixed",
  "unknown",
  "boulder",
  "ice",
  "toprope",
  "deepwater",
  "aid",
  "dry",
];

export function classifyClimbStyle(tags: Record<string, string> | undefined): StatStyleKey {
  if (!tags) return "unknown";
  // Mixed (ice) routes are M-graded climbs on rock and ice: a different thing from trad rock routes
  if (tags["climbing:mixed"] === "yes" || tags["climbing:grade:mixed"]) return "mixed";
  if (isTradRoute(tags)) return "trad";
  const extracted = extractRouteStyle(tags);
  if (extracted === "viaferrata") return "viaferrata";
  if (extracted === "boulder") return "boulder";
  if (extracted === "ice") return "ice";
  if (extracted === "aid") return "aid";
  if (extracted === "dry") return "dry";
  if (extracted === "toprope") return "toprope";
  if (extracted === "deepwater") return "deepwater";
  if (tags["climbing:sport"] === "yes") return "sport";
  return "unknown";
}

export interface TypeDistributionEntry {
  style: StatStyleKey;
  label: string;
  color: string;
  count: number;
}

export interface SectorStatsSummary {
  total: number;
  ungraded: number;
  categories: {
    route: number;
    boulder: number;
    ice: number;
    other: number;
  };
  typeDistribution: TypeDistributionEntry[];
}

/** Aggregated climbing counts of a list of features (a subtree, flat) */
export function computeSectorStats(features: OsmFeature[]): SectorStatsSummary {
  const styles = new Map<StatStyleKey, number>();
  const categories = { route: 0, boulder: 0, ice: 0, other: 0 };
  let total = 0;
  let ungraded = 0;

  for (const feature of features) {
    const type = featureToTypeOSM(feature);
    const tags = feature.tags ?? {};
    const parsedGrade = getGrade(tags);
    const isGradedBoulder = type === "area" && tags.climbing === "boulder" && !!parsedGrade;
    if (type !== "route" && !isGradedBoulder) continue;
    total++;

    const style = classifyClimbStyle(tags);
    styles.set(style, (styles.get(style) ?? 0) + 1);

    if (style === "boulder") categories.boulder++;
    else if (style === "ice" || style === "mixed") categories.ice++;
    else if (style === "aid" || style === "dry") categories.other++;
    else categories.route++;

    if (!parsedGrade || parsedGrade.v.scale === "unknown" || !getScale(parsedGrade.v.scale)) ungraded++;
  }

  const typeDistribution: TypeDistributionEntry[] = STAT_STYLE_ORDER.filter((style) => (styles.get(style) ?? 0) > 0).map(
    (style) => ({
      style,
      label: STAT_STYLE_LABELS[style],
      color: STAT_STYLE_COLORS[style],
      count: styles.get(style)!,
    }),
  );

  return { total, ungraded, categories, typeDistribution };
}
