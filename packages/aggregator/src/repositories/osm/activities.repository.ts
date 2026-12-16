import { BasicOsmType } from "@bloknote/common";
import z from "zod";

import { db } from "../../database/client";
import { selectActivitySchema } from "../../database/schema";

export type ActivityRow = z.infer<typeof selectActivitySchema>;

const getActivitiesStatement = db.prepare(`SELECT 1;`);

export function list(osm_type: BasicOsmType, osm_id: number) {
  return getActivitiesStatement.all(osm_type, osm_id) as ActivityRow[];
}
