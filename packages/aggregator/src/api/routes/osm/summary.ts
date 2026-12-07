import { BasicOsmType } from "@bloknote/common";
import { Hono } from "hono";

import * as summaryRepository from "../../../repositories/osm/summary";

const ratings = new Hono();

ratings.get("/osm/:osm_type/:osm_id", async (c) => {
  const { osm_type, osm_id } = c.req.param();

  return summaryRepository.getSummary(
    osm_type as BasicOsmType,
    parseInt(osm_id),
  );
});

export default ratings;
