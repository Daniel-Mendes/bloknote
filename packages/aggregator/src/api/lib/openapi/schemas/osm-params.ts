import { z } from "@hono/zod-openapi";

const OsmElementId = z
  .string()
  .regex(/^[nwr]\d+$/)
  .transform((value) => ({
    osm_type: {
      n: "node",
      w: "way",
      r: "relation",
    }[value[0]] as "node" | "way" | "relation",
    osm_id: Number(value.slice(1)),
  }))
  .refine(({ osm_id }) => Number.isSafeInteger(osm_id) && osm_id > 0)
  .openapi({
    param: {
      name: "osm_element_id",
      in: "path",
      required: true,
    },
    example: "n195861551",
  });

const OsmParamsSchema = z
  .object({
    osm_element_id: OsmElementId,
  })
  .openapi("OsmParams");

export default OsmParamsSchema;
