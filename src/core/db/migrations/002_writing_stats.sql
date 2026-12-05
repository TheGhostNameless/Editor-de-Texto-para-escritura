-- Escritura: contador persistente por documento, registro diario y ajustes.
ALTER TABLE documents
  ADD COLUMN word_count INTEGER NOT NULL DEFAULT 0 CHECK (word_count >= 0);

CREATE TABLE writing_log (
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  log_date     TEXT NOT NULL, -- YYYY-MM-DD en la fecha local del equipo
  words_written INTEGER NOT NULL DEFAULT 0 CHECK (words_written >= 0),
  updated_at   TEXT NOT NULL,
  PRIMARY KEY (workspace_id, log_date)
);
CREATE INDEX idx_writing_log_date ON writing_log(log_date);

CREATE TABLE settings (
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  key          TEXT NOT NULL,
  value        TEXT NOT NULL,
  updated_at   TEXT NOT NULL,
  PRIMARY KEY (workspace_id, key)
);

-- Meta inicial por proyecto; puede cambiarse desde la futura pantalla de Metas.
INSERT INTO settings (workspace_id, key, value, updated_at)
SELECT id, 'daily_word_goal', '500', datetime('now')
FROM workspaces;
