CREATE TABLE translations (
  id TEXT PRIMARY KEY,
  speaker TEXT NOT NULL CHECK (speaker IN ('Klient', 'Szef')),
  phrase TEXT NOT NULL,
  meaning TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'published')),
  submitted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  revision INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX translations_status_date ON translations(status, submitted_at);
