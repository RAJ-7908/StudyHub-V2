-- Table for the files that the new site shares with all visitors.
-- Run it once against your D1 database "studyhub-db" (see the steps in chat).

CREATE TABLE IF NOT EXISTS shared_files (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'notes',
  subject_id TEXT NOT NULL,
  size_kb INTEGER NOT NULL DEFAULT 0,
  pages INTEGER NOT NULL DEFAULT 0,
  uploaded_by TEXT NOT NULL DEFAULT 'Student',
  uploaded_at TEXT NOT NULL,
  downloads INTEGER NOT NULL DEFAULT 0,
  tags_json TEXT NOT NULL DEFAULT '[]',
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published',
  week INTEGER,
  concept_idx_json TEXT NOT NULL DEFAULT '[]'
);

CREATE INDEX IF NOT EXISTS idx_shared_files_uploaded_at ON shared_files (uploaded_at);
CREATE INDEX IF NOT EXISTS idx_shared_files_subject ON shared_files (subject_id);
