import type { Scale } from "../types";
import { buildReverseTable, normalizeFromGradeMappings } from "../builder";
import { aid } from "./aid";

const equivalents = new Map([
  ["C0", "A0"],
  ["C0/C1", "A0/A1"],
  ["C1", "A1"],
  ["C1+", "A1+"],
  ["C1/C2", "A1/A2"],
  ["C2", "A2"],
  ["C2+", "A2+"],
  ["C2/C3", "A2/A3"],
  ["C3", "A3"],
  ["C3+", "A3+"],
]);
const gradeMapping = new Map(
  [...equivalents].map(([clean, traditional]) => [clean, aid.gradeMapping.get(traditional)!]),
);
const alternateNames = new Map([
  ["C0/1", "C0/C1"],
  ["C1/2", "C1/C2"],
  ["C2/3", "C2/C3"],
]);
const normalizer = normalizeFromGradeMappings(gradeMapping, alternateNames);

export const cleanAid: Scale<"CleanAid"> = {
  id: "CleanAid",
  name: "Clean aid",
  description:
    "Clean aid grades (C0-C3+) rate aid climbing without hammering: removable protection and fixed gear are placed without a hammer, so pitons and other hammered placements are not used.",
  gradeType: "aid",
  gradeMapping,
  numberToGradeTable: buildReverseTable(gradeMapping),
  alternateNames,
  normalize: (grade) => normalizer(grade.trim().toUpperCase()),
  usedIn: "Primarily North America",
  flags: "🇺🇸",
  osmTagName: "aid",
  usageCount: 0,
};
