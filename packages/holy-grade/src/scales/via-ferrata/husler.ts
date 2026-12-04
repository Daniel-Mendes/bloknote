import type { Scale } from "../types";
import { buildReverseTable, normalizeFromGradeMappings } from "../builder";

/**
 * The Hüsler scale (K1-K6), the de-facto international via ferrata difficulty scale named
 * after Eugen Hüsler, author of the standard German-language via ferrata guidebooks.
 * OSM's `via_ferrata_scale` tag encodes this scale numerically (1..6, with an optional
 * "+" or "-" suffix marking the top or bottom of the grade — issue #395), so the numbers
 * are listed as alternate names.
 *
 * Ranks are shared with the Schall (French) via ferrata scale — K1..K6 correspond to
 * F, PD, AD, D, TD, ED — so the two interconvert exactly.
 */
const gradeMapping: Scale["gradeMapping"] = new Map([
  ["K1", 10],
  ["K1/K2", 15],
  ["K2", 20],
  ["K2/K3", 25],
  ["K3", 30],
  ["K3/K4", 35],
  ["K4", 40],
  ["K4/K5", 45],
  ["K5", 50],
  ["K5/K6", 55],
  ["K6", 60],
]);

const alternateNames = new Map<string, string>([
  ["1", "K1"],
  ["2", "K2"],
  ["3", "K3"],
  ["4", "K4"],
  ["5", "K5"],
  ["6", "K6"],
  ["1/2", "K1/K2"],
  ["2/3", "K2/K3"],
  ["3/4", "K3/K4"],
  ["4/5", "K4/K5"],
  ["5/6", "K5/K6"],
  // OSM's Key:via_ferrata_scale allows a "+" or "-" after the value for via ferratas on the top
  // or bottom of the grade (issue #395): "3+" sits at the K3/K4 transition, "3-" at K2/K3, and
  // the extremes clamp to the pure grades
  ["1+", "K1/K2"],
  ["2+", "K2/K3"],
  ["3+", "K3/K4"],
  ["4+", "K4/K5"],
  ["5+", "K5/K6"],
  ["2-", "K1/K2"],
  ["3-", "K2/K3"],
  ["4-", "K3/K4"],
  ["5-", "K4/K5"],
  ["6-", "K5/K6"],
  ["1-", "K1"],
  ["6+", "K6"],
]);

const normalizer = normalizeFromGradeMappings(gradeMapping, alternateNames);

export const husler: Scale<"Huesler"> = {
  id: "Huesler",
  name: "Hüsler",
  description:
    "The via ferrata difficulty scale by Eugen Hüsler (K1-K6), from K1 (very easy, sportive walking) to K6 (very hard, requiring real climbing technique).",
  gradeType: "viaFerrata",
  gradeMapping,
  numberToGradeTable: buildReverseTable(gradeMapping),
  alternateNames,
  normalize: (grade) => normalizer(grade.trim().toUpperCase()),
  flags: "🏔️",
  usageCount: 0,
};
