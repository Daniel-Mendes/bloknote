import { BasicOsmType } from "@bloknote/common";

import { db } from "../../database/client";

const getSummaryStatement = db.prepare(`
  WITH
    rating_stats AS (
      SELECT AVG(rating) AS average, COUNT(*) AS count
      FROM ratings
      WHERE osm_type = ? AND osm_id = ?
    ),
    bookmark_stats AS (
      SELECT COUNT(*) AS count
      FROM bookmarks
      WHERE osm_type = ? AND osm_id = ?
    ),
    comment_stats AS (
      SELECT COUNT(*) AS count
      FROM comments
      WHERE osm_type = ? AND osm_id = ?
    )
  SELECT
    rating_stats.average AS ratings_average,
    rating_stats.count AS ratings_count,
    bookmark_stats.count AS bookmarks_count,
    comment_stats.count AS comments_count
  FROM rating_stats, bookmark_stats, comment_stats;
`);

interface SummaryResult {
  ratings_average: number;
  ratings_count: number;
  bookmarks_count: number;
  comments_count: number;
}

export function getSummary(osm_type: BasicOsmType, osm_id: number) {
  const params = Array(3).fill([osm_type, osm_id]).flat();

  const summary = getSummaryStatement.get(...params) as SummaryResult;

  // should be precomputed and stored in a summary table
  const distribution = null;

  return Response.json({
    subject: { type: osm_type, id: osm_id },
    rating: {
      average: summary.ratings_average,
      count: summary.ratings_count,
      // distribution,
    },
    bookmarks: {
      count: summary.bookmarks_count,
    },
    comments: {
      count: summary.comments_count,
    },
  });
}
