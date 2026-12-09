import type { Scale } from "../types";
import { buildReverseTable, normalizeFromGradeMappings } from "../builder";

/**
 * The Schall scale, the French via ferrata difficulty scale (also used in Italy), from F
 * (facile) to ED (extrêmement difficile).
 *
 * Ranks are shared with the Hüsler (K) scale and the French alpinism scale — F..ED correspond
 * to K1..K6 — so they interconvert exactly.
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
]);

const normalizer = normalizeFromGradeMappings(gradeMapping, alternateNames);

export const schall: Scale<"Schall"> = {
  id: "Schall",
  name: "Schall",
  nameAlt: "French via ferrata",
  description:
    "The French via ferrata scale by Roger Schall, from F (facile) to ED (extrêmement difficile), used in France and Italy.",
  gradeType: "viaFerrata",
  gradeMapping,
  numberToGradeTable: buildReverseTable(gradeMapping),
  alternateNames,
  normalize: (grade) => normalizer(grade.trim().toUpperCase()),
  flags: "🇫🇷🇮🇹",
  usageCount: 0,
};
