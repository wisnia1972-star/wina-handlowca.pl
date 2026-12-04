CREATE TABLE stories (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  author TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'published')),
  submitted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  published_at TEXT,
  revision INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX stories_status_date ON stories(status, published_at DESC);

CREATE TABLE reactions (
  story_id TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  stamp TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('znam', 'boli', 'zasluzyl')),
  PRIMARY KEY (story_id, stamp)
);
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
INSERT INTO settings (key, value) VALUES ('browser_secret', lower(hex(randomblob(32))));

CREATE TABLE request_limits (
  key TEXT PRIMARY KEY,
  expires INTEGER NOT NULL,
  count INTEGER NOT NULL
);
CREATE INDEX request_limits_expiry ON request_limits(expires);
