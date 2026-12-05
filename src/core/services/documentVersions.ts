import { randomUUID } from 'node:crypto';
import type { Db } from '../db/database';
import type { DocumentVersionInfo } from '../api';

export function createDocumentVersion(db: Db, documentId: string, label = 'Guardado manual'): DocumentVersionInfo {
  const document = db.prepare('SELECT content FROM documents WHERE id = ?').get(documentId) as { content: string } | undefined;
  if (!document) throw new Error('No se encontró el documento.');

  const latest = db.prepare(
    'SELECT content FROM document_versions WHERE document_id = ? ORDER BY created_at DESC LIMIT 1',
  ).get(documentId) as { content: string } | undefined;
  if (latest?.content === document.content) {
    const existing = db.prepare(
      `SELECT id, document_id AS documentId, label, created_at AS createdAt
         FROM document_versions WHERE document_id = ? ORDER BY created_at DESC LIMIT 1`,
    ).get(documentId) as DocumentVersionInfo;
    return existing;
  }

  const version: DocumentVersionInfo = {
    id: randomUUID(), documentId, label: label.slice(0, 100), createdAt: new Date().toISOString(),
  };
  db.prepare(
    'INSERT INTO document_versions (id, document_id, content, label, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(version.id, documentId, document.content, version.label, version.createdAt);
  return version;
}

export function listDocumentVersions(db: Db, documentId: string): DocumentVersionInfo[] {
  return db.prepare(
    `SELECT id, document_id AS documentId, label, created_at AS createdAt
       FROM document_versions WHERE document_id = ? ORDER BY created_at DESC`,
  ).all(documentId) as DocumentVersionInfo[];
}

export function getDocumentVersion(db: Db, versionId: string) {
  return db.prepare(
    `SELECT id, content, label, created_at AS createdAt
       FROM document_versions WHERE id = ?`,
  ).get(versionId) as { id: string; content: string; label: string | null; createdAt: string } | undefined ?? null;
}

export function restoreDocumentVersion(db: Db, versionId: string): void {
  const version = db.prepare(
    `SELECT document_id AS documentId, content FROM document_versions WHERE id = ?`,
  ).get(versionId) as { documentId: string; content: string } | undefined;
  if (!version) throw new Error('La versión seleccionada ya no existe.');

  const current = db.prepare('SELECT title, content FROM documents WHERE id = ?').get(version.documentId) as
    { title: string; content: string } | undefined;
  if (!current) throw new Error('No se encontró el documento.');

  const restore = db.transaction(() => {
    if (current.content !== version.content) {
      db.prepare(
        'INSERT INTO document_versions (id, document_id, content, label, created_at) VALUES (?, ?, ?, ?, ?)',
      ).run(randomUUID(), version.documentId, current.content, 'Antes de restaurar', new Date().toISOString());
    }
    const parsed: unknown = JSON.parse(version.content);
    const words = countWords(collectText(parsed));
    db.prepare('UPDATE documents SET content = ?, word_count = ?, updated_at = ? WHERE id = ?')
      .run(version.content, words, new Date().toISOString(), version.documentId);

    // Mantiene sincronizado el índice de menciones después de restaurar contenido antiguo.
    const workspace = db.prepare('SELECT workspace_id AS workspaceId FROM documents WHERE id = ?')
      .get(version.documentId) as { workspaceId: string };
    db.prepare('DELETE FROM mentions WHERE document_id = ?').run(version.documentId);
    const entities = db.prepare('SELECT id, title FROM entities WHERE workspace_id = ? AND deleted_at IS NULL')
      .all(workspace.workspaceId) as Array<{ id: string; title: string }>;
    const plainText = collectText(parsed);
    const addMention = db.prepare('INSERT OR IGNORE INTO mentions (document_id, entity_id) VALUES (?, ?)');
    for (const entity of entities) {
      const escaped = entity.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(`(^|[^\\p{L}\\p{N}_])@${escaped}(?=$|[^\\p{L}\\p{N}_])`, 'iu');
      if (pattern.test(plainText)) addMention.run(version.documentId, entity.id);
    }
  });
  restore();
}

function collectText(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const value = node as { type?: unknown; text?: unknown; content?: unknown };
  if (value.type === 'text') return typeof value.text === 'string' ? value.text : '';
  if (value.type === 'hardBreak') return ' ';
  if (!Array.isArray(value.content)) return '';
  return value.content.map(collectText).join(' ');
}
function countWords(text: string): number {
  const value = text.trim(); return value ? value.split(/\s+/u).length : 0;
}
