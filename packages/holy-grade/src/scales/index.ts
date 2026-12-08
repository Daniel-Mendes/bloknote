export { french } from "./route/french";
export { fb } from "./bouldering/fb";
export { yds } from "./route/yds";
export { uiaa } from "./route/uiaa";
export { saxon } from "./route/saxon";
export { ukTech } from "./route/uk-tech";
export { ukAdj } from "./danger/uk-adj";
export { ydsDanger } from "./danger/yds-danger";
export { scandinavian } from "./route/scandinavian";
export { ewbank } from "./route/ewbank";
export { polish } from "./route/polish";
export { hueco } from "./bouldering/hueco";
export { wi } from "./other/wi";
export { mixed } from "./other/mixed";
export { dryTooling } from "./other/dry-tooling";
export { aid } from "./other/aid";
export { cleanAid } from "./other/clean-aid";
export { husler } from "./via-ferrata/husler";
export { schall } from "./via-ferrata/schall";
export { sac } from "./via-ferrata/sac";
export { frenchAlpinism } from "./alpinism/french";

import type {
  AidScaleId,
  AlpinismScaleId,
  BoulderScaleId,
  DangerScaleId,
  GradeType,
  IceScaleId,
  RouteScaleId,
  Scale,
  ScaleId,
  ViaFerrataScaleId,
} from "./types";

import { french } from "./route/french";
import { fb } from "./bouldering/fb";
import { yds } from "./route/yds";
import { uiaa } from "./route/uiaa";
import { saxon } from "./route/saxon";
import { ukTech } from "./route/uk-tech";
import { ukAdj } from "./danger/uk-adj";
import { ydsDanger } from "./danger/yds-danger";
import { scandinavian } from "./route/scandinavian";
import { ewbank } from "./route/ewbank";
import { polish } from "./route/polish";
import { hueco } from "./bouldering/hueco";
import { wi } from "./other/wi";
import { mixed } from "./other/mixed";
import { dryTooling } from "./other/dry-tooling";
import { aid } from "./other/aid";
import { cleanAid } from "./other/clean-aid";
import { husler } from "./via-ferrata/husler";
import { schall } from "./via-ferrata/schall";
import { sac } from "./via-ferrata/sac";
import { frenchAlpinism } from "./alpinism/french";

export const allScales: Scale[] = [
  french,
  yds,
  uiaa,
  saxon,
  ukTech,
  scandinavian,
  ewbank,
  polish,
  fb,
  hueco,
  wi,
  mixed,
  dryTooling,
  aid,
  cleanAid,
  ukAdj,
  ydsDanger,
  husler,
  schall,
  sac,
  frenchAlpinism,
];

export const scalesById: Map<ScaleId, Scale> = new Map(allScales.map((s) => [s.id, s]));

export const {
  allAidScales,
  allAlpinismScales,
  allBoulderScales,
  allDangerScales,
  allIceScales,
  allRouteScales,
  allViaFerrataScales,
} = getScalesByType(allScales);

function getScalesByType(scales: Scale[]) {
  const allRouteScales: Scale<RouteScaleId>[] = [];
  const allBoulderScales: Scale<BoulderScaleId>[] = [];
  const allIceScales: Scale<IceScaleId>[] = [];
  const allAidScales: Scale<AidScaleId>[] = [];
  const allDangerScales: Scale<DangerScaleId>[] = [];
  const allViaFerrataScales: Scale<ViaFerrataScaleId>[] = [];
  const allAlpinismScales: Scale<AlpinismScaleId>[] = [];

  for (const scale of scales) {
    // A scale primarily belongs to its gradeType, and can also serve additional types
    // (e.g. the French alpinism scale also grades via ferratas).
    const types = new Set<GradeType>([scale.gradeType, ...(scale.alsoFor ?? [])]);
    for (const type of types) {
      switch (type) {
        case "route":
          allRouteScales.push(scale as Scale<RouteScaleId>);
          break;
        case "boulder":
          allBoulderScales.push(scale as Scale<BoulderScaleId>);
          break;
        case "ice":
          allIceScales.push(scale as Scale<IceScaleId>);
          break;
        case "aid":
          allAidScales.push(scale as Scale<AidScaleId>);
          break;
        case "danger":
          allDangerScales.push(scale as Scale<DangerScaleId>);
          break;
        case "viaFerrata":
          allViaFerrataScales.push(scale as Scale<ViaFerrataScaleId>);
          break;
        case "alpinism":
          allAlpinismScales.push(scale as Scale<AlpinismScaleId>);
          break;
      }
    }
  }
  return {
    allRouteScales,
    allBoulderScales,
    allIceScales,
    allAidScales,
    allDangerScales,
    allViaFerrataScales,
    allAlpinismScales,
  };
}

export function getScale(id: ScaleId): Scale | undefined {
  return scalesById.get(id);
}
