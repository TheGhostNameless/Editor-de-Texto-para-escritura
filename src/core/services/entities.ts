import { randomUUID } from 'node:crypto';
import type { Db } from '../db/database';
import type { EntityInfo } from '../api';

export function listEntities(db: Db, workspaceId: string, typeId?: string): EntityInfo[] {
  const rows = db.prepare(`
    SELECT e.id, e.workspace_id AS workspaceId, e.type_id AS typeId,
           t.name AS typeName, e.title, e.code, e.data, e.parent_id AS parentId,
           e.updated_at AS updatedAt
      FROM entities e JOIN entity_types t ON t.id = e.type_id
     WHERE e.workspace_id = ? AND e.deleted_at IS NULL
       AND (? IS NULL OR e.type_id = ?)
     ORDER BY t.sort_order, e.title COLLATE NOCASE
  `).all(workspaceId, typeId ?? null, typeId ?? null) as Array<Omit<EntityInfo, 'data'> & { data: string }>;
  return rows.map((row) => ({ ...row, data: parseData(row.data) }));
}

export function createEntity(
  db: Db, workspaceId: string, typeId: string, title: string,
  data: Record<string, unknown> = {}, parentId: string | null = null,
): EntityInfo {
  const cleanTitle = title.trim().slice(0, 200);
  if (!cleanTitle) throw new Error('El nombre de la entidad no puede estar vacío.');
  const type = db.prepare('SELECT name, code_prefix AS codePrefix FROM entity_types WHERE id = ? AND workspace_id = ?').get(typeId, workspaceId) as { name: string; codePrefix: string | null } | undefined;
  if (!type) throw new Error('El tipo seleccionado no pertenece a este proyecto.');
  if (parentId) assertParent(db, workspaceId, parentId);
  const id = randomUUID();
  const now = new Date().toISOString();
  let code: string | null = null;
  const create = db.transaction(() => {
    if (type.codePrefix) {
      const counter = db.prepare('SELECT next_value AS nextValue FROM type_counters WHERE type_id = ?').get(typeId) as { nextValue: number } | undefined;
      const nextValue = counter?.nextValue ?? 1;
      code = `${type.codePrefix}-${String(nextValue).padStart(3, '0')}`;
      db.prepare('INSERT INTO type_counters (type_id, next_value) VALUES (?, ?) ON CONFLICT(type_id) DO UPDATE SET next_value = excluded.next_value').run(typeId, nextValue + 1);
    }
    db.prepare(`INSERT INTO entities (id, workspace_id, type_id, code, title, data, parent_id, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(id, workspaceId, typeId, code, cleanTitle, JSON.stringify(data), parentId, now, now);
  });
  create();
  return { id, workspaceId, typeId, typeName: type.name, title: cleanTitle, code, data, parentId, updatedAt: now };
}

export function updateEntity(db: Db, id: string, title: string, data: Record<string, unknown>, parentId: string | null = null): void {
  const cleanTitle = title.trim().slice(0, 200);
  if (!cleanTitle) throw new Error('El nombre de la entidad no puede estar vacío.');
  const current = db.prepare('SELECT workspace_id AS workspaceId FROM entities WHERE id = ? AND deleted_at IS NULL').get(id) as { workspaceId: string } | undefined;
  if (!current) throw new Error('No se encontró la entidad.');
  if (parentId === id) throw new Error('Una entidad no puede ser su propia entidad superior.');
  if (parentId) assertParent(db, current.workspaceId, parentId);
  db.prepare('UPDATE entities SET title = ?, data = ?, parent_id = ?, updated_at = ? WHERE id = ?')
    .run(cleanTitle, JSON.stringify(data), parentId, new Date().toISOString(), id);
}

export function deleteEntity(db: Db, id: string): void {
  const result = db.prepare('DELETE FROM entities WHERE id = ?').run(id);
  if (result.changes === 0) throw new Error('No se encontró la entidad.');
}

function assertParent(db: Db, workspaceId: string, parentId: string): void {
  const parent = db.prepare('SELECT 1 FROM entities WHERE id = ? AND workspace_id = ? AND deleted_at IS NULL').get(parentId, workspaceId);
  if (!parent) throw new Error('La entidad superior no pertenece a este proyecto.');
}

function parseData(raw: string): Record<string, unknown> {
  try { const value: unknown = JSON.parse(raw); return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}; }
  catch { return {}; }
}
