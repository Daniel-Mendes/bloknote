import { BasicOsmType } from "@bloknote/common";
import { Hono } from "hono";

import * as ticksRepository from "../../../repositories/osm/ticks";

const ticks = new Hono();

ticks.get("/osm/:osm_type/:osm_id/ticks", async (c) => {
  const { osm_type, osm_id } = c.req.param();

  return ticksRepository.list(osm_type as BasicOsmType, parseInt(osm_id));
});

export default ticks;
