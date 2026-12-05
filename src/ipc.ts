import { BrowserWindow, dialog, ipcMain } from 'electron';
import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { exportOfficeFile, importOfficeFile } from './core/services/fileFormats';
import type { Db } from './core/db/database';
import { createWorkspace, deleteWorkspace, listTypes, listWorkspaces } from './core/services/workspace';
import { createEntity, deleteEntity, listEntities, updateEntity } from './core/services/entities';
import { createDocumentVersion, getDocumentVersion, listDocumentVersions, restoreDocumentVersion } from './core/services/documentVersions';
import {
  createDocument,
  renameDocument,
  deleteDocument,
  getDocument,
  listDocuments,
  saveDocument,
} from './core/services/documents';

export function registerIpc(db: Db): void {
  ipcMain.handle('workspace:list', () => listWorkspaces(db));
  ipcMain.handle('workspace:create', (_e, name: string, template: string) =>
    createWorkspace(db, name, template),
  );
  ipcMain.handle('workspace:delete', (_e, id: string) => deleteWorkspace(db, id));
  ipcMain.handle('types:list', (_e, workspaceId: string) => listTypes(db, workspaceId));
  ipcMain.handle('entities:list', (_e, workspaceId: string, typeId?: string) => listEntities(db, workspaceId, typeId));
  ipcMain.handle('entities:create', (_e, workspaceId: string, typeId: string, title: string, data?: Record<string, unknown>, parentId?: string | null) => createEntity(db, workspaceId, typeId, title, data, parentId));
  ipcMain.handle('entities:update', (_e, id: string, title: string, data: Record<string, unknown>, parentId?: string | null) => updateEntity(db, id, title, data, parentId));
  ipcMain.handle('entities:delete', (_e, id: string) => deleteEntity(db, id));

  ipcMain.handle('documents:list', (_e, workspaceId: string) => listDocuments(db, workspaceId));
  ipcMain.handle('documents:create', (_e, workspaceId: string, title: string) =>
    createDocument(db, workspaceId, title),
  );
  ipcMain.handle('documents:get', (_e, id: string) => getDocument(db, id));
  ipcMain.handle('documents:rename', (_e, id: string, title: string) => renameDocument(db, id, title));
  ipcMain.handle('documents:delete', (_e, id: string) => deleteDocument(db, id));
  ipcMain.handle('documents:save', (_e, id: string, title: string, content: string) =>
    saveDocument(db, id, title, content),
  );
  ipcMain.handle('documents:versions:create', (_e, id: string, label?: string) => createDocumentVersion(db, id, label));
  ipcMain.handle('documents:versions:list', (_e, id: string) => listDocumentVersions(db, id));
  ipcMain.handle('documents:versions:get', (_e, id: string) => getDocumentVersion(db, id));
  ipcMain.handle('documents:versions:restore', (_e, id: string) => restoreDocumentVersion(db, id));
}


// Importación y exportación de formatos de oficina.
ipcMain.handle('files:import-office', async () => {
  const result = await dialog.showOpenDialog({
    title: 'Importar documento', properties: ['openFile'],
    filters: [{ name: 'Documentos de oficina', extensions: ['docx', 'odt'] }],
  });
  if (result.canceled || !result.filePaths[0]) return null;
  const filePath = result.filePaths[0];
  return importOfficeFile(basename(filePath), await readFile(filePath));
});

ipcMain.handle('files:export', async (event, payload: { title: string; format: string; html: string; css?: string }) => {
  const formats: Record<string, { name: string; extension: string }> = {
    html: { name: 'Página HTML', extension: 'html' },
    md: { name: 'Markdown', extension: 'md' },
    txt: { name: 'Texto', extension: 'txt' },
    docx: { name: 'Microsoft Word', extension: 'docx' },
    odt: { name: 'OpenDocument Text', extension: 'odt' },
    pdf: { name: 'Documento PDF', extension: 'pdf' },
  };
  const format = formats[payload.format];
  if (!format) throw new Error('Formato de exportación no compatible.');
  const safeFileName = (payload.title || 'Documento').replace(/[\\/:*?"<>|]/g, '_');
  const result = await dialog.showSaveDialog({
    title: 'Guardar documento', defaultPath: `${safeFileName}.${format.extension}`,
    filters: [{ name: format.name, extensions: [format.extension] }],
  });
  if (result.canceled || !result.filePath) return false;
  let data: Buffer;
  if (payload.format === 'docx' || payload.format === 'odt') data = exportOfficeFile(payload.format, payload.html);
  else if (payload.format === 'pdf') {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win) throw new Error('No se encontró la ventana del editor.');
    data = await win.webContents.printToPDF({ printBackground: true, pageSize: 'A4', margins: { top: 0.65, bottom: 0.65, left: 0.7, right: 0.7 } });
  } else if (payload.format === 'html') {
    const css = (payload.css ?? '').replace(/<\/style/gi, '<\\/style');
    const safeTitle = payload.title.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] ?? ch));
    data = Buffer.from(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safeTitle}</title><style>body{max-width:900px;margin:40px auto;padding:0 28px;font-family:Georgia,serif;line-height:1.7}.yruama-document{white-space:normal}${css}</style></head><body><main class="yruama-document">${payload.html}</main></body></html>`, 'utf8');
  } else if (payload.format === 'md') {
    const plain = payload.html.replace(/<br\s*\/?\s*>/gi,'\n').replace(/<\/(p|h[1-6]|li)>/gi,'\n\n').replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi,'# $1\n\n').replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi,'## $1\n\n').replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi,'### $1\n\n').replace(/<(strong|b)>([\s\S]*?)<\/\1>/gi,'**$2**').replace(/<(em|i)>([\s\S]*?)<\/\1>/gi,'*$2*').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
    data = Buffer.from(plain, 'utf8');
  } else {
    data = Buffer.from(payload.html.replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' '), 'utf8');
  }
  await writeFile(result.filePath, data);
  return true;
});
