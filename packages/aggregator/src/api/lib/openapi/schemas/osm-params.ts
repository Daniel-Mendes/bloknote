import { z } from "@hono/zod-openapi";

const OsmParamsSchema = z
  .object({
    osm_type: z.enum(["node", "way", "relation"]).openapi({
      param: {
        name: "osm_type",
        in: "path",
        required: true,
      },
      required: ["osm_type"],
      example: "node",
    }),
    osm_id: z.coerce
      .number()
      .int()
      .positive()
      .openapi({
        param: {
          name: "osm_id",
          in: "path",
          required: true,
        },
        required: ["osm_id"],
        example: 123456,
      }),
  })
  .openapi("OsmParams");

export default OsmParamsSchema;
