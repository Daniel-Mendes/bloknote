import type { Scale } from "../types";
import { buildReverseTable, normalizeFromGradeMappings } from "../builder";

/**
 * The French alpinism scale, the standard difficulty scale for alpine routes, from F (facile)
 * to ED (extrêmement difficile) and ABO (abominable).
 *
 * It also grades via ferratas: its grades are the ones of the Schall scale, whose ranks are
 * shared with the Hüsler (K) scale — F..ED correspond to K1..K6 — so the three interconvert
 * exactly; ABO sits above ED. The Italian via ferrata scale is the same scale without the
 * PD/AD split, so it is covered by these grades.
 */
const gradeMapping: Scale["gradeMapping"] = new Map([
  ["F", 10],
  ["F/PD", 16],
  ["PD", 20],
  ["PD/AD", 26],
  ["AD", 30],
  ["AD/D", 36],
  ["D", 40],
  ["D/TD", 46],
  ["TD", 50],
  ["TD/ED", 56],
  ["ED", 60],
  ["ABO", 70],
]);

const alternateNames = new Map<string, string>([
  ["FACILE", "F"],
  ["PEU DIFFICILE", "PD"],
  ["ASSEZ DIFFICILE", "AD"],
  ["DIFFICILE", "D"],
  ["TRES DIFFICILE", "TD"],
  ["TRÈS DIFFICILE", "TD"],
  ["EXTRÊMEMENT DIFFICILE", "ED"],
  ["EXTREMEMENT DIFFICILE", "ED"],
  ["ABOMINABLE", "ABO"],
  ["F+", "F/PD"],
  ["PD+", "PD/AD"],
  ["AD+", "AD/D"],
  ["D+", "D/TD"],
  ["TD+", "TD/ED"],
]);

const normalizer = normalizeFromGradeMappings(gradeMapping, alternateNames);

export const frenchAlpinism: Scale<"FrenchAlpinism"> = {
  id: "FrenchAlpinism",
  name: "French alpinism",
  description:
    "The French alpine difficulty scale, from F (facile) to ED (extrêmement difficile) and ABO (abominable). Used for alpine routes and, through the grades it shares with the Schall scale, for via ferratas.",
  gradeType: "alpinism",
  alsoFor: ["viaFerrata"],
  gradeMapping,
  numberToGradeTable: buildReverseTable(gradeMapping),
  alternateNames,
  normalize: (grade) => normalizer(grade.trim().toUpperCase()),
  usedIn: "Alpine regions worldwide",
  flags: "🇫🇷",
  usageCount: 0,
};