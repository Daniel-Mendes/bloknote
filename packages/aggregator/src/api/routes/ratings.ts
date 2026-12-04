import { BasicOsmType } from "@bloknote/common";
import { Hono } from "hono";

import * as ratingsRepository from "../../repositories/ratings";

const ratings = new Hono();

ratings.get("/osm/:osm_type/:osm_id/ratings", async (c) => {
  const { osm_type, osm_id } = c.req.param();

  return ratingsRepository.getByOsmIdentifier(
    osm_type as BasicOsmType,
    parseInt(osm_id),
  );
});

export default ratings;
