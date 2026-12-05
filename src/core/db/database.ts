import Database from 'better-sqlite3';
import schemaSql from './schema.sql?raw';
import writingStatsMigration from './migrations/002_writing_stats.sql?raw';
import worldHierarchyMigration from './migrations/003_world_hierarchy.sql?raw';
import documentHistoryMigration from './migrations/004_document_history.sql?raw';

export type Db = Database.Database;

type Migration = {
  version: number;
  sql: string;
  after?: (db: Db) => void;
};

const migrations: Migration[] = [
  { version: 2, sql: writingStatsMigration, after: backfillDocumentWordCounts },
  { version: 3, sql: worldHierarchyMigration },
  { version: 4, sql: documentHistoryMigration },
];

// Recibe la ruta del archivo: el núcleo no depende de Electron.
export function openDatabase(filePath: string): Db {
  const db = new Database(filePath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  try {
    migrate(db);
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

function migrate(db: Db): void {
  const hasMeta = db
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'schema_meta'")
    .get();

  if (!hasMeta) {
    db.exec(schemaSql); // La estructura inicial queda registrada como versión 1.
  }

  const meta = db
    .prepare("SELECT value FROM schema_meta WHERE key = 'version'")
    .get() as { value: string } | undefined;

  if (!meta) {
    throw new Error('La base de datos no contiene schema_meta.version.');
  }

  let currentVersion = Number(meta.value);
  if (!Number.isInteger(currentVersion) || currentVersion < 1) {
    throw new Error(`Versión de esquema no válida: ${meta.value}`);
  }

  for (const migration of migrations) {
    if (migration.version <= currentVersion) continue;

    const applyMigration = db.transaction(() => {
      db.exec(migration.sql);
      migration.after?.(db);
      db.prepare("UPDATE schema_meta SET value = ? WHERE key = 'version'").run(
        String(migration.version),
      );
    });

    applyMigration();
    currentVersion = migration.version;
  }
}

function backfillDocumentWordCounts(db: Db): void {
  const rows = db.prepare('SELECT id, content FROM documents').all() as Array<{
    id: string;
    content: string;
  }>;
  const update = db.prepare('UPDATE documents SET word_count = ? WHERE id = ?');

  for (const row of rows) {
    update.run(countWordsFromJson(row.content), row.id);
  }
}

function countWordsFromJson(rawContent: string): number {
  try {
    const content: unknown = JSON.parse(rawContent);
    const text = collectText(content);
    const trimmed = text.trim();
    return trimmed ? trimmed.split(/\s+/u).length : 0;
  } catch {
    return 0;
  }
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
