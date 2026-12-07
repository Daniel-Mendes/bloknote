import { BasicOsmType } from "@bloknote/common";
import { Hono } from "hono";

import * as commentsRepository from "../../../repositories/osm/comments";

const comments = new Hono();

comments.get("/osm/:osm_type/:osm_id/comments", async (c) => {
  const { osm_type, osm_id } = c.req.param();

  return commentsRepository.list(osm_type as BasicOsmType, parseInt(osm_id));
});

export default comments;
