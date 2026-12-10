CREATE TABLE IF NOT EXISTS ratings (
  uri TEXT PRIMARY KEY,
  cid TEXT NOT NULL,
  author TEXT NOT NULL,

  osm_type TEXT NOT NULL
    CHECK (osm_type IN ('node', 'way', 'relation')),

  osm_id INTEGER NOT NULL,
  rating INTEGER NOT NULL
    CHECK (rating BETWEEN 0 AND 120),

  created_at TEXT NOT NULL,
  indexed_at TEXT NOT NULL DEFAULT (
    strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  )
);

CREATE INDEX IF NOT EXISTS idx_ratings_subject
  ON ratings (osm_type, osm_id);

CREATE INDEX IF NOT EXISTS idx_ratings_author
  ON ratings (author);

CREATE INDEX IF NOT EXISTS idx_ratings_subject_author_created
  ON ratings (osm_type, osm_id, author, created_at DESC, uri DESC);