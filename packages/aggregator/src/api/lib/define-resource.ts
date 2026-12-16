import { createDefineResource } from "@nizam-os/hono-jsonapi";
import { env } from "../../config/env";
import { CommentRow } from "../../repositories/osm/comments.repository";
import { TickRow } from "../../repositories/osm/ticks.repository";
import { BookmarkRow } from "../../repositories/osm/bookmarks.repository";
import { RatingRow } from "../../repositories/osm/ratings.repository";
import { attemptStyle } from "../../../../common/src/lexicons/org/bloknote/logbook/tick.defs";
import { ActivityRow } from "../../repositories/osm/activities.repository";

export const defineResource = createDefineResource({
  links: { base: env.API_BASE_PATH },
});

export const Element = defineResource({
  type: "elements",
  attributes: [],
  serialize: (row) => ({
    // id: row.osm_element_id,
    id: "",
  }),
  relationships: {
    comments: {
      type: "comments",
      cardinality: "many",
      resource: () => Comments,
    },
    bookmarks: {
      type: "bookmarks",
      cardinality: "many",
      resource: () => Bookmarks,
    },
    ratings: {
      type: "ratings",
      cardinality: "many",
      resource: () => Ratings,
    },
    ticks: {
      type: "ticks",
      cardinality: "many",
      resource: () => Ticks,
    },
  },
});

export const Comments = defineResource({
  type: "comments",
  attributes: ["cid", "author", "text", "createdAt", "indexedAt"],
  serialize: (row: CommentRow) => ({
    id: row.uri,
    attributes: {
      cid: row.cid,
      author: row.author,
      text: row.text,
      createdAt: row.created_at,
    },
  }),
});

export const Activities = defineResource({
  type: "activities",
  attributes: ["cid", "author", "createdAt", "indexedAt"],
  serialize: (row: ActivityRow) => ({
    id: row.uri,
    attributes: {
      cid: row.cid,
      author: row.author,
      createdAt: row.created_at,
    },
  }),
});

export const Ticks = defineResource({
  type: "ticks",
  attributes: [
    "cid",
    "author",
    "outcome",
    "sendStyle",
    "attemptStyle",
    "hangs",
    "ascentInfo",
    "comment",
    "name",
    "grade",
    "locationHint",
    "climbedAt",
    "createdAt",
    "indexedAt",
  ],
  serialize: (row: TickRow) => ({
    id: row.uri,
    attributes: {
      cid: row.cid,
      author: row.author,
      outcome: row.outcome,
      sendStyle: row.send_style,
      attemptStyle: row.attempt_style,
      hangs: row.hangs,
      ascentInfo: row.ascent_info,
      comment: row.comment,
      name: row.name,
      grade: row.grade,
      locationHint: row.location_hint,
      climbedAt: row.climbed_at,
      createdAt: row.created_at,
    },
  }),
});

export const Bookmarks = defineResource({
  type: "bookmarks",
  attributes: ["cid", "author", "createdAt", "indexedAt"],
  serialize: (row: BookmarkRow) => ({
    id: row.uri,
    attributes: {
      cid: row.cid,
      author: row.author,
      createdAt: row.created_at,
    },
  }),
});

export const Ratings = defineResource({
  type: "ratings",
  attributes: ["cid", "author", "rating", "createdAt", "indexedAt"],
  serialize: (row: RatingRow) => ({
    id: row.uri,
    attributes: {
      cid: row.cid,
      author: row.author,
      rating: row.rating,
      createdAt: row.created_at,
    },
  }),
});
