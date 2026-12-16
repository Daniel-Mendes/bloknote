import { createRoute, z } from "@hono/zod-openapi";

import * as HttpStatusCodes from "../../http-status-codes.ts";
import jsonContent from "../../lib/openapi/helpers/json-content.ts";
import {
  selectBookmarksSchema,
  selectCommentsSchema,
  selectRatingsSchema,
  selectSummarySchema,
  selectTicksSchema,
} from "../../../database/schema.ts";
import createErrorSchema from "../../lib/openapi/schemas/create-error-schema.ts";
import OsmParamsSchema from "../../lib/openapi/schemas/osm-params.ts";

const tags = ["osm"];

export const summary = createRoute({
  method: "get",
  path: "/osm/{osm_type}/{osm_id}",
  request: {
    params: OsmParamsSchema,
  },
  tags,
  responses: {
    [HttpStatusCodes.OK]: jsonContent(
      selectSummarySchema,
      "Summary of the specified OSM resource",
    ),
    [HttpStatusCodes.UNPROCESSABLE_ENTITY]: jsonContent(
      createErrorSchema(OsmParamsSchema),
      "Invalid OSM resource parameters",
    ),
  },
});

export const comments = createRoute({
  method: "get",
  path: "/osm/{osm_type}/{osm_id}/comments",
  request: {
    params: OsmParamsSchema,
  },
  tags,
  responses: {
    [HttpStatusCodes.OK]: jsonContent(
      z.array(selectCommentsSchema),
      "List of comments for the specified OSM resource",
    ),
    [HttpStatusCodes.UNPROCESSABLE_ENTITY]: jsonContent(
      createErrorSchema(OsmParamsSchema),
      "Invalid OSM resource parameters",
    ),
  },
});

export const ticks = createRoute({
  method: "get",
  path: "/osm/{osm_type}/{osm_id}/ticks",
  request: {
    params: OsmParamsSchema,
  },
  tags,
  responses: {
    [HttpStatusCodes.OK]: jsonContent(
      z.array(selectTicksSchema),
      "List of ticks for the specified OSM resource",
    ),
    [HttpStatusCodes.UNPROCESSABLE_ENTITY]: jsonContent(
      createErrorSchema(OsmParamsSchema),
      "Invalid OSM resource parameters",
    ),
  },
});

export const ticksBatch = createRoute({
  method: "post",
  path: "/osm/ticks-batch",
  request: {
    body: jsonContent(
      z.object({
        subjects: z
          .array(
            z.object({
              type: z.enum(["node", "way", "relation"]),
              id: z.coerce.number().int().positive(),
            }),
          )
          .max(500),
      }),
      "The OSM subjects to list the ticks of",
    ),
  },
  tags,
  responses: {
    [HttpStatusCodes.OK]: jsonContent(
      z.array(selectTicksSchema),
      "List of the ticks of every specified OSM resource",
    ),
    [HttpStatusCodes.UNPROCESSABLE_ENTITY]: jsonContent(
      createErrorSchema(OsmParamsSchema),
      "Invalid OSM resource parameters",
    ),
  },
});

export const bookmarks = createRoute({
  method: "get",
  path: "/osm/{osm_type}/{osm_id}/bookmarks",
  request: {
    params: OsmParamsSchema,
  },
  tags,
  responses: {
    [HttpStatusCodes.OK]: jsonContent(
      z.array(selectBookmarksSchema),
      "List of bookmarks for the specified OSM resource",
    ),
    [HttpStatusCodes.UNPROCESSABLE_ENTITY]: jsonContent(
      createErrorSchema(OsmParamsSchema),
      "Invalid OSM resource parameters",
    ),
  },
});

export const ratings = createRoute({
  method: "get",
  path: "/osm/{osm_type}/{osm_id}/ratings",
  request: {
    params: OsmParamsSchema,
  },
  tags,
  responses: {
    [HttpStatusCodes.OK]: jsonContent(
      z.array(selectRatingsSchema),
      "List of ratings for the specified OSM resource",
    ),
    [HttpStatusCodes.UNPROCESSABLE_ENTITY]: jsonContent(
      createErrorSchema(OsmParamsSchema),
      "Invalid OSM resource parameters",
    ),
  },
});

export type OsmSummaryRoute = typeof summary;
export type OsmCommentsRoute = typeof comments;
export type OsmTicksRoute = typeof ticks;
export type OsmTicksBatchRoute = typeof ticksBatch;
export type OsmRatingsRoute = typeof ratings;
export type OsmBookmarksRoute = typeof bookmarks;
