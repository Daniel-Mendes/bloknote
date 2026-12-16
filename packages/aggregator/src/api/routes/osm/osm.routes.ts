import { createRoute, z } from "@hono/zod-openapi";
import { validationResponse } from "@nizam-os/hono-ban/openapi";

import * as HttpStatusCodes from "../../http-status-codes.ts";
import {
  jsonContent,
  jsonApiContent,
  jsonApiCollectionDocumentSchema,
} from "../../lib/openapi/helpers/index.ts";
import { OsmParamsSchema } from "../../lib/openapi/schemas";
import { ban } from "../../lib/create-app.ts";
import {
  selectBookmarkSchema,
  selectCommentSchema,
  selectRatingSchema,
  selectSummarySchema,
  selectTickSchema,
} from "../../../database/schema.ts";

const tags = ["elements"];

export const summary = createRoute({
  method: "get",
  path: "/elements/{osm_element_id}",
  request: {
    params: OsmParamsSchema,
  },
  tags,
  summary: "Get a summary of an osm element",
  responses: {
    [HttpStatusCodes.OK]: jsonContent(
      selectSummarySchema,
      "Summary of the specified OSM element",
    ),
    [HttpStatusCodes.UNPROCESSABLE_ENTITY]: validationResponse(ban, {
      description: "Validation failed for param osm_element_id",
    }),
  },
});

export const activities = createRoute({
  method: "get",
  path: "/elements/{osm_element_id}/activities",
  request: {
    params: OsmParamsSchema,
  },
  tags,
  summary: "Get activities of an osm element",
  responses: {
    [HttpStatusCodes.OK]: jsonApiContent(
      jsonApiCollectionDocumentSchema("activities", selectCommentSchema),
      "List of activities for the specified OSM element",
    ),
    [HttpStatusCodes.UNPROCESSABLE_ENTITY]: validationResponse(ban, {
      description: "Validation failed for param osm_element_id",
    }),
  },
});

export const comments = createRoute({
  method: "get",
  path: "/elements/{osm_element_id}/comments",
  request: {
    params: OsmParamsSchema,
  },
  tags,
  summary: "Get comments of an osm element",
  responses: {
    [HttpStatusCodes.OK]: jsonApiContent(
      jsonApiCollectionDocumentSchema("comments", selectCommentSchema),
      "List of comments for the specified OSM element",
    ),
    [HttpStatusCodes.UNPROCESSABLE_ENTITY]: validationResponse(ban, {
      description: "Validation failed for param osm_element_id",
    }),
  },
});

export const ticks = createRoute({
  method: "get",
  path: "/elements/{osm_element_id}/ticks",
  request: {
    params: OsmParamsSchema,
  },
  tags,
  summary: "Get ticks of an osm element",
  responses: {
    [HttpStatusCodes.OK]: jsonApiContent(
      jsonApiCollectionDocumentSchema("ticks", selectTickSchema),
      "List of ticks for the specified OSM element",
    ),
    [HttpStatusCodes.UNPROCESSABLE_ENTITY]: validationResponse(ban, {
      description: "Validation failed for param osm_element_id",
    }),
  },
});

export const bookmarks = createRoute({
  method: "get",
  path: "/elements/{osm_element_id}/bookmarks",
  request: {
    params: OsmParamsSchema,
  },
  tags,
  summary: "Get bookmarks of an osm element",
  responses: {
    [HttpStatusCodes.OK]: jsonApiContent(
      jsonApiCollectionDocumentSchema("bookmarks", selectBookmarkSchema),
      "List of bookmarks for the specified OSM element",
    ),
    [HttpStatusCodes.UNPROCESSABLE_ENTITY]: validationResponse(ban, {
      description: "Validation failed for param osm_element_id",
    }),
  },
});

export const ratings = createRoute({
  method: "get",
  path: "/elements/{osm_element_id}/ratings",
  request: {
    params: OsmParamsSchema,
  },
  tags,
  summary: "Get ratings of an osm element",
  responses: {
    [HttpStatusCodes.OK]: jsonApiContent(
      jsonApiCollectionDocumentSchema("ratings", selectRatingSchema),
      "List of ratings for the specified OSM element",
    ),
    [HttpStatusCodes.UNPROCESSABLE_ENTITY]: validationResponse(ban, {
      description: "Validation failed for param osm_element_id",
    }),
  },
});

export type OsmElementSummaryRoute = typeof summary;
export type OsmElementActivitiesRoute = typeof activities;
export type OsmElementCommentsRoute = typeof comments;
export type OsmElementTicksRoute = typeof ticks;
export type OsmElementRatingsRoute = typeof ratings;
export type OsmElementBookmarksRoute = typeof bookmarks;
