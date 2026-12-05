-- Jerarquía de tipos (p. ej. Personajes -> Especies) e instancias (p. ej. País -> Ciudad).
ALTER TABLE entity_types ADD COLUMN parent_type_id TEXT REFERENCES entity_types(id) ON DELETE SET NULL;
ALTER TABLE entities ADD COLUMN parent_id TEXT REFERENCES entities(id) ON DELETE SET NULL;
CREATE INDEX idx_entities_parent ON entities(parent_id);
CREATE INDEX idx_entity_types_parent ON entity_types(parent_type_id);
