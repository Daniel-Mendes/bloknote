import type { Scale } from "../types";
import { buildReverseTable, normalizeFromGradeMappings } from "../builder";

const gradeMapping: Scale["gradeMapping"] = new Map([
  ["T1", 10],
  ["T2", 20],
  ["T3", 30],
  ["T4", 40],
  ["T5", 50],
  ["T6", 60],
]);

const alternateNames = new Map<string, string>([
  ["HIKING", "T1"],
  ["MOUNTAIN_HIKING", "T2"],
  ["DEMANDING_MOUNTAIN_HIKING", "T3"],
  ["ALPINE_HIKING", "T4"],
  ["DEMANDING_ALPINE_HIKING", "T5"],
  ["DIFFICULT_ALPINE_HIKING", "T6"],
]);

const normalizer = normalizeFromGradeMappings(gradeMapping, alternateNames);

export const sac: Scale<"SAC"> = {
  id: "SAC",
  name: "SAC hiking scale",
  description:
    "The Swiss Alpine Club hiking scale (T1-T6), used in OpenStreetMap's sac_scale tag and as a difficulty reference for some via ferratas.",
  gradeType: "viaFerrata",
  gradeMapping,
  numberToGradeTable: buildReverseTable(gradeMapping),
  alternateNames,
  normalize: (grade) => normalizer(grade.trim().toUpperCase()),
  usedIn: "Switzerland and Alpine regions",
  flags: "🇨🇭",
  osmTagName: "sac_scale",
  usageCount: 0,
};
