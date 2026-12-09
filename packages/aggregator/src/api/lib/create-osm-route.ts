import { BasicOsmType } from "@bloknote/common";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";

import OsmParamsSchema from "./openapi/schemas/osm-params";

type OsmListRepository = {
  list(osm_type: BasicOsmType, osm_id: number): Response;
};

export function createOsmListRoute(
  resource: string,
  repository: OsmListRepository,
) {
  const route = new Hono();

  route.get(
    `/osm/:osm_type/:osm_id/${resource}`,
    zValidator("param", OsmParamsSchema),
    async (c) => {
      const { osm_type, osm_id } = c.req.valid("param");

      return repository.list(osm_type, osm_id);
    },
  );

  return route;
}
