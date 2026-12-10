CREATE TABLE IF NOT EXISTS ticks (
  uri TEXT PRIMARY KEY,
  cid TEXT NOT NULL,
  author TEXT NOT NULL,

  osm_type TEXT CHECK (osm_type IN ('node', 'way', 'relation')),
  osm_id INTEGER,

  outcome TEXT,
  send_style TEXT,
  attempt_style TEXT,
  hangs INTEGER,
  ascent_info TEXT CHECK (json_valid(ascent_info)),
  comment TEXT,
  name TEXT,
  grade TEXT,
  location_hint TEXT CHECK (json_valid(location_hint)),

  climbed_at TEXT,
  created_at TEXT NOT NULL,
  indexed_at TEXT NOT NULL DEFAULT (
    strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  )
);

CREATE INDEX IF NOT EXISTS idx_ticks_subject
  ON ticks (osm_type, osm_id);

CREATE INDEX IF NOT EXISTS idx_ticks_author
  ON ticks (author);