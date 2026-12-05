-- Esquema núcleo (SQLite). Compatible con PostgreSQL cambiando TEXT(json) -> JSONB.
-- Historias y SRS son solo plantillas sobre este mismo modelo.

PRAGMA foreign_keys = ON;

-- Proyecto: una historia, un SRS, etc.
CREATE TABLE workspaces (
  id          TEXT PRIMARY KEY,            -- UUID
  name        TEXT NOT NULL,
  template    TEXT,                        -- 'story' | 'srs' | 'blank'
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

-- Tipos definidos por el usuario: "Personajes", "Requisitos funcionales"...
CREATE TABLE entity_types (
  id            TEXT PRIMARY KEY,
  workspace_id  TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  key           TEXT NOT NULL,             -- 'character', 'requirement'
  name          TEXT NOT NULL,
  icon          TEXT,
  color         TEXT,
  code_prefix   TEXT,                      -- 'RF' -> RF-001 (opcional)
  fields_schema TEXT NOT NULL DEFAULT '[]',-- JSON: definición de campos
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  UNIQUE (workspace_id, key)
);

-- Contador para códigos automáticos (RF-001, RF-002...)
CREATE TABLE type_counters (
  type_id    TEXT PRIMARY KEY REFERENCES entity_types(id) ON DELETE CASCADE,
  next_value INTEGER NOT NULL DEFAULT 1
);

-- Documento de texto enriquecido (JSON de TipTap)
CREATE TABLE documents (
  id          TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  title       TEXT NOT NULL DEFAULT '',
  content     TEXT NOT NULL DEFAULT '{}',  -- JSON del editor
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

-- Instancia de un tipo: un personaje, un requisito, un lugar...
CREATE TABLE entities (
  id           TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  type_id      TEXT NOT NULL REFERENCES entity_types(id) ON DELETE RESTRICT,
  code         TEXT,                       -- 'RF-012' (si el tipo tiene prefijo)
  title        TEXT NOT NULL,
  data         TEXT NOT NULL DEFAULT '{}', -- JSON: valores de los campos
  document_id  TEXT REFERENCES documents(id) ON DELETE SET NULL,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL,
  deleted_at   TEXT                        -- borrado lógico
);
CREATE INDEX idx_entities_type ON entities(workspace_id, type_id);
CREATE UNIQUE INDEX idx_entities_code ON entities(workspace_id, code) WHERE code IS NOT NULL;

-- Tipos de conexión: "aparece en", "depende de", "verifica"...
CREATE TABLE link_types (
  id            TEXT PRIMARY KEY,
  workspace_id  TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  key           TEXT NOT NULL,
  name          TEXT NOT NULL,             -- "depende de"
  inverse_name  TEXT,                      -- "es requerido por"
  color         TEXT,
  UNIQUE (workspace_id, key)
);

-- Conexiones entre entidades (trazabilidad / relaciones)
CREATE TABLE links (
  id           TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  source_id    TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  target_id    TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  link_type_id TEXT NOT NULL REFERENCES link_types(id) ON DELETE RESTRICT,
  note         TEXT,
  created_at   TEXT NOT NULL,
  CHECK (source_id <> target_id),
  UNIQUE (source_id, target_id, link_type_id)
);
CREATE INDEX idx_links_source ON links(source_id);
CREATE INDEX idx_links_target ON links(target_id);

-- Índice derivado: qué documentos mencionan a qué entidades (@RF-012)
CREATE TABLE mentions (
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  entity_id   TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  PRIMARY KEY (document_id, entity_id)
);

-- Historial de versiones (snapshots)
CREATE TABLE document_versions (
  id          TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  label       TEXT,
  created_at  TEXT NOT NULL
);
CREATE INDEX idx_versions_doc ON document_versions(document_id, created_at);

-- Etiquetas transversales
CREATE TABLE tags (
  id           TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  color        TEXT,
  UNIQUE (workspace_id, name)
);
CREATE TABLE entity_tags (
  entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  tag_id    TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (entity_id, tag_id)
);

-- Búsqueda de texto completo
CREATE VIRTUAL TABLE search_index USING fts5(
  entity_id UNINDEXED, title, body
);

-- Control de migraciones
CREATE TABLE schema_meta (key TEXT PRIMARY KEY, value TEXT);
INSERT INTO schema_meta VALUES ('version', '1');
