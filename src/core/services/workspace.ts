import { randomUUID } from 'node:crypto';
import type { Db } from '../db/database';
import { storyTemplate, srsTemplate, type TemplatePack } from '../types';
import type { TypeInfo, WorkspaceInfo } from '../api';

const blankTemplate: TemplatePack = {
  key: 'blank',
  name: 'En blanco',
  entityTypes: [],
  linkTypes: [],
};

const templates: Record<string, TemplatePack> = {
  story: storyTemplate,
  srs: srsTemplate,
  blank: blankTemplate,
};

export function listWorkspaces(db: Db): WorkspaceInfo[] {
  return db
    .prepare('select id, name, template from workspaces order by created_at')
    .all() as WorkspaceInfo[];
}

export function createWorkspace(db: Db, name: string, templateKey: string): WorkspaceInfo {
  const pack = templates[templateKey];
  if (!pack) throw new Error(`Plantilla desconocida: ${templateKey}`);

  const cleanName = name.trim() || 'Mi proyecto';
  const now = new Date().toISOString();
  const id = randomUUID();

  const insertAll = db.transaction(() => {
    db.prepare(
      'insert into workspaces (id, name, template, created_at, updated_at) values (?, ?, ?, ?, ?)',
    ).run(id, cleanName, pack.key, now, now);

    db.prepare(
      `insert into settings (workspace_id, key, value, updated_at)
       values (?, 'daily_word_goal', '500', ?)`,
    ).run(id, now);

    const insType = db.prepare(
      `insert into entity_types
         (id, workspace_id, key, name, icon, color, code_prefix, fields_schema, sort_order, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const insCounter = db.prepare('insert into type_counters (type_id) values (?)');

    for (const t of pack.entityTypes) {
      const typeId = randomUUID();
      insType.run(
        typeId, id, t.key, t.name, t.icon ?? null, t.color ?? null,
        t.codePrefix ?? null, JSON.stringify(t.fields), t.sortOrder, now, now,
      );
      if (t.codePrefix) insCounter.run(typeId);
    }

    const insLink = db.prepare(
      'insert into link_types (id, workspace_id, key, name, inverse_name, color) values (?, ?, ?, ?, ?, ?)',
    );
    for (const l of pack.linkTypes) {
      insLink.run(randomUUID(), id, l.key, l.name, l.inverseName ?? null, l.color ?? null);
    }
  });
  insertAll();

  return { id, name: cleanName, template: pack.key };
}

export function deleteWorkspace(db: Db, id: string): void {
  const remove = db.transaction(() => {
    db.prepare('DELETE FROM entities WHERE workspace_id = ?').run(id);
    db.prepare('DELETE FROM entity_types WHERE workspace_id = ?').run(id);
    db.prepare('DELETE FROM link_types WHERE workspace_id = ?').run(id);
    return db.prepare('DELETE FROM workspaces WHERE id = ?').run(id);
  });
  const result = remove();
  if (result.changes === 0) throw new Error('No se encontró el proyecto.');
}

export function listTypes(db: Db, workspaceId: string): TypeInfo[] {
  return db
    .prepare(
      `select t.id, t.key, t.name, t.icon, t.color, t.parent_type_id as parentTypeId,
              (select count(*) from entities e
                where e.type_id = t.id and e.deleted_at is null) as count
         from entity_types t
        where t.workspace_id = ?
        order by t.sort_order, t.name`,
    )
    .all(workspaceId) as TypeInfo[];
}
