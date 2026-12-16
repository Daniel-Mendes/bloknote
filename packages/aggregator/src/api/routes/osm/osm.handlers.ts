import { AppRouteHandler } from "../../lib/types";
import * as HttpStatusCodes from "../../http-status-codes.ts";

import {
  OsmElementActivitiesRoute,
  OsmElementBookmarksRoute,
  OsmElementCommentsRoute,
  OsmElementRatingsRoute,
  OsmElementSummaryRoute,
  OsmElementTicksRoute,
} from "./osm.routes";

import * as commentsRepository from "../../../repositories/osm/comments.repository.ts";
import * as ticksRepository from "../../../repositories/osm/ticks.repository.ts";
import * as bookmarksRepository from "../../../repositories/osm/bookmarks.repository.ts";
import * as ratingsRepository from "../../../repositories/osm/ratings.repository.ts";
import * as summaryRepository from "../../../repositories/osm/summary.repository.ts";
import * as activitiesRepository from "../../../repositories/osm/activities.repository.ts";
import {
  collectionDocument,
  include,
  resourceDocument,
  respond,
} from "@nizam-os/hono-jsonapi";
import {
  Activities,
  Bookmarks,
  Comments,
  Element,
  Ratings,
  Ticks,
} from "../../lib/define-resource.ts";
import { env } from "../../../config/env.ts";

export const summary: AppRouteHandler<OsmElementSummaryRoute> = async (c) => {
  const {
    osm_element_id: { osm_type, osm_id },
  } = c.req.valid("param");

  const osm_element_id = c.req.param("osm_element_id");

  const summary = summaryRepository.getSummary(osm_type, osm_id);
  const related = `${env.API_BASE_PATH}/elements/${osm_element_id}`;

  // return c.json(
  //   {
  //     ratings: {
  //       count: summary.ratings_count,
  //       average: summary.ratings_average,
  //     },
  //     bookmarks: { count: summary.bookmarks_count },
  //     ticks: { count: summary.ticks_count },
  //     comments: { count: summary.comments_count },
  //   },
  //   HttpStatusCodes.OK,
  // );

  return respond(
    c,
    {
      jsonapi: {
        version: "1.1",
      },
      data: {
        type: "elements",
        id: osm_element_id,
        attributes: { osm_type, osm_id },
        relationships: {
          ratings: {
            links: { related: `${related}/ratings` },
            meta: {
              count: summary.ratings_count,
              average: summary.ratings_average,
            },
          },
          comments: {
            links: { related: `${related}/comments` },
            meta: { count: summary.comments_count },
          },
          bookmarks: {
            links: { related: `${related}/bookmarks` },
            meta: { count: summary.bookmarks_count },
          },
          ticks: {
            links: { related: `${related}/ticks` },
            meta: { count: summary.ticks_count },
          },
        },
      },
    },
    HttpStatusCodes.OK,
  );
};

export const activities: AppRouteHandler<OsmElementActivitiesRoute> = async (
  c,
) => {
  const {
    osm_element_id: { osm_type, osm_id },
  } = c.req.valid("param");

  const activities = activitiesRepository.list(osm_type, osm_id);

  return respond(
    c,
    collectionDocument(Activities, activities),
    HttpStatusCodes.OK,
  );
};

export const comments: AppRouteHandler<OsmElementCommentsRoute> = async (c) => {
  const {
    osm_element_id: { osm_type, osm_id },
  } = c.req.valid("param");

  const comments = commentsRepository.list(osm_type, osm_id);

  return respond(c, collectionDocument(Comments, comments), HttpStatusCodes.OK);
};

export const ticks: AppRouteHandler<OsmElementTicksRoute> = async (c) => {
  const {
    osm_element_id: { osm_type, osm_id },
  } = c.req.valid("param");

  const ticks = ticksRepository.list(osm_type, osm_id);

  return respond(c, collectionDocument(Ticks, ticks), HttpStatusCodes.OK);
};

export const bookmarks: AppRouteHandler<OsmElementBookmarksRoute> = async (
  c,
) => {
  const {
    osm_element_id: { osm_type, osm_id },
  } = c.req.valid("param");

  const bookmarks = bookmarksRepository.list(osm_type, osm_id);

  return respond(
    c,
    collectionDocument(Bookmarks, bookmarks),
    HttpStatusCodes.OK,
  );
};

export const ratings: AppRouteHandler<OsmElementRatingsRoute> = async (c) => {
  const {
    osm_element_id: { osm_type, osm_id },
  } = c.req.valid("param");

  const ratings = ratingsRepository.list(osm_type, osm_id);

  return respond(c, collectionDocument(Ratings, ratings), HttpStatusCodes.OK);
};
