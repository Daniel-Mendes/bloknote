CREATE TABLE IF NOT EXISTS comments (
  uri TEXT PRIMARY KEY,
  cid TEXT NOT NULL,
  author TEXT NOT NULL,

  osm_type TEXT NOT NULL
    CHECK (osm_type IN ('node', 'way', 'relation')),

  osm_id INTEGER NOT NULL,
  text TEXT NOT NULL,

  created_at TEXT NOT NULL,
  indexed_at TEXT NOT NULL DEFAULT (
    strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  )
);

CREATE INDEX IF NOT EXISTS idx_comments_subject
  ON comments (osm_type, osm_id);

CREATE INDEX IF NOT EXISTS idx_comments_author
  ON comments (author);