import { BasicOsmType } from "@bloknote/common";
import { Hono } from "hono";

import * as bookmarksRepository from "../../../repositories/osm/bookmarks";

const bookmarks = new Hono();

bookmarks.get("/osm/:osm_type/:osm_id/bookmarks", async (c) => {
  const { osm_type, osm_id } = c.req.param();

  return bookmarksRepository.list(osm_type as BasicOsmType, parseInt(osm_id));
});

export default bookmarks;
