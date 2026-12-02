import { convertGrade, getScale } from "@bloknote/holy-grade";
import { gradingScales } from "#lib/data/grading-scales.svelte.js";
import type { Grade } from "#lib/types.js";

export function displayLogbookGrade(grade: Grade): Grade {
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
