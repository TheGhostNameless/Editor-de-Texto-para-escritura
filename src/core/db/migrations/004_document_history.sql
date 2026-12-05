-- Historial de versiones. La tabla ya existe en instalaciones nuevas (schema v1),
-- pero se garantiza para bases antiguas o instalaciones parciales.
CREATE TABLE IF NOT EXISTS document_versions (
  id          TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  label       TEXT,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_versions_doc ON document_versions(document_id, created_at);
