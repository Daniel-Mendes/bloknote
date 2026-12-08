CREATE TABLE IF NOT EXISTS bookmarks (
  uri TEXT PRIMARY KEY,
  cid TEXT NOT NULL,
  author TEXT NOT NULL,

  osm_type TEXT NOT NULL
    CHECK (osm_type IN ('node', 'way', 'relation')),

  osm_id INTEGER NOT NULL,

  created_at TEXT,
  indexed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_subject
  ON bookmarks (osm_type, osm_id);

CREATE INDEX IF NOT EXISTS idx_bookmarks_author
  ON bookmarks (author);