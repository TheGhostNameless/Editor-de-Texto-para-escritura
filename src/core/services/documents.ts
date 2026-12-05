import { randomUUID } from 'node:crypto';
import type { Db } from '../db/database';
import type { DocumentFull, DocumentInfo } from '../api';

const EMPTY_DOC = JSON.stringify({ type: 'doc', content: [{ type: 'paragraph' }] });

export function listDocuments(db: Db, workspaceId: string): DocumentInfo[] {
  return db
    .prepare(
      `select id, title, updated_at as updatedAt, word_count as wordCount
         from documents
        where workspace_id = ?
        order by updated_at desc`,
    )
    .all(workspaceId) as DocumentInfo[];
}

export function createDocument(db: Db, workspaceId: string, title: string): DocumentFull {
  const id = randomUUID();
  const now = new Date().toISOString();
  const cleanTitle = title.slice(0, 200);
  db.prepare(
    `insert into documents (id, workspace_id, title, content, word_count, created_at, updated_at)
     values (?, ?, ?, ?, 0, ?, ?)`,
  ).run(id, workspaceId, cleanTitle, EMPTY_DOC, now, now);
  return { id, title: cleanTitle, updatedAt: now, content: EMPTY_DOC, wordCount: 0 };
}

export function renameDocument(db: Db, id: string, title: string): void {
  const cleanTitle = title.trim().slice(0, 200);
  if (!cleanTitle) throw new Error('El nombre del documento no puede estar vacío.');
  const result = db.prepare('UPDATE documents SET title = ?, updated_at = ? WHERE id = ?')
    .run(cleanTitle, new Date().toISOString(), id);
  if (result.changes === 0) throw new Error('No se encontró el documento que intentas renombrar.');
}

export function deleteDocument(db: Db, id: string): void {
  const result = db.prepare('DELETE FROM documents WHERE id = ?').run(id);
  if (result.changes === 0) throw new Error('No se encontró el documento que intentas eliminar.');
}

export function getDocument(db: Db, id: string): DocumentFull | null {
  const row = db
    .prepare(
      `select id, title, content, updated_at as updatedAt, word_count as wordCount
         from documents where id = ?`,
    )
    .get(id) as DocumentFull | undefined;
  return row ?? null;
}

export function saveDocument(db: Db, id: string, title: string, content: string): void {
  const parsed: unknown = JSON.parse(content); // valida el JSON antes de modificar la BD
  const wordCount = countWords(collectText(parsed));
  const now = new Date();
  const timestamp = now.toISOString();
  const logDate = localDateKey(now);

  const save = db.transaction(() => {
    const previous = db
      .prepare('SELECT workspace_id AS workspaceId, word_count AS wordCount FROM documents WHERE id = ?')
      .get(id) as { workspaceId: string; wordCount: number } | undefined;

    if (!previous) throw new Error('No se encontró el documento que intentas guardar.');

    db.prepare(
      `update documents
          set title = ?, content = ?, word_count = ?, updated_at = ?
        where id = ?`,
    ).run(title.slice(0, 200), content, wordCount, timestamp, id);

    // Recalcula las menciones (@Nombre) del documento a partir de las entidades del proyecto.
    db.prepare('DELETE FROM mentions WHERE document_id = ?').run(id);
    const entities = db.prepare('SELECT id, title FROM entities WHERE workspace_id = ? AND deleted_at IS NULL')
      .all(previous.workspaceId) as Array<{ id: string; title: string }>;
    const plainText = collectText(parsed);
    const addMention = db.prepare('INSERT OR IGNORE INTO mentions (document_id, entity_id) VALUES (?, ?)');
    for (const entity of entities) {
      const escaped = entity.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const mentionPattern = new RegExp(`(^|[^\\p{L}\\p{N}_])@${escaped}(?=$|[^\\p{L}\\p{N}_])`, 'iu');
      if (mentionPattern.test(plainText)) addMention.run(id, entity.id);
    }

    // Solo se contabiliza el crecimiento neto para que el autoguardado no duplique palabras.
    const wordsAdded = Math.max(0, wordCount - previous.wordCount);
    if (wordsAdded > 0) {
      db.prepare(
        `INSERT INTO writing_log (workspace_id, log_date, words_written, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(workspace_id, log_date) DO UPDATE SET
           words_written = writing_log.words_written + excluded.words_written,
           updated_at = excluded.updated_at`,
      ).run(previous.workspaceId, logDate, wordsAdded, timestamp);
    }
  });

  save();
}

function collectText(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const value = node as { type?: unknown; text?: unknown; content?: unknown };

  if (value.type === 'text') return typeof value.text === 'string' ? value.text : '';
  if (value.type === 'hardBreak') return ' ';
  if (!Array.isArray(value.content)) return '';

  const separator = value.type === 'paragraph' || value.type === 'heading' || value.type === 'codeBlock'
    ? ''
    : ' ';
  return value.content.map(collectText).join(separator);
}

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/u).length : 0;
}

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
