-- Adds the columns that hold the real file, and the table that holds small files.
-- Run once on the database:
--   npx wrangler d1 execute studyhub-db --remote --file=schema-files.sql --yes
-- If a line says "duplicate column name", that column is already there. That is fine.

ALTER TABLE shared_files ADD COLUMN r2_key TEXT;
ALTER TABLE shared_files ADD COLUMN mime_type TEXT;
ALTER TABLE shared_files ADD COLUMN file_name TEXT;
ALTER TABLE shared_files ADD COLUMN size_bytes INTEGER NOT NULL DEFAULT 0;

-- Small files (up to 2 MB) can live here, inside the free D1 database.
CREATE TABLE IF NOT EXISTS file_blobs (
  id TEXT PRIMARY KEY,
  data BLOB NOT NULL,
  mime_type TEXT,
  file_name TEXT,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
