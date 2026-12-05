import { contextBridge, ipcRenderer } from 'electron';
import type { Api } from './core/api';

const api: Api = {
  listWorkspaces: () => ipcRenderer.invoke('workspace:list'),
  createWorkspace: (name, template) => ipcRenderer.invoke('workspace:create', name, template),
  deleteWorkspace: (id) => ipcRenderer.invoke('workspace:delete', id),
  listTypes: (workspaceId) => ipcRenderer.invoke('types:list', workspaceId),
  listEntities: (workspaceId, typeId) => ipcRenderer.invoke('entities:list', workspaceId, typeId),
  createEntity: (workspaceId, typeId, title, data, parentId) => ipcRenderer.invoke('entities:create', workspaceId, typeId, title, data, parentId),
  updateEntity: (id, title, data, parentId) => ipcRenderer.invoke('entities:update', id, title, data, parentId),
  deleteEntity: (id) => ipcRenderer.invoke('entities:delete', id),

  listDocuments: (workspaceId) => ipcRenderer.invoke('documents:list', workspaceId),
  createDocument: (workspaceId, title) => ipcRenderer.invoke('documents:create', workspaceId, title),
  renameDocument: (id, title) => ipcRenderer.invoke('documents:rename', id, title),
  deleteDocument: (id) => ipcRenderer.invoke('documents:delete', id),
  getDocument: (id) => ipcRenderer.invoke('documents:get', id),
  saveDocument: (id, title, content) => ipcRenderer.invoke('documents:save', id, title, content),
  createDocumentVersion: (id, label) => ipcRenderer.invoke('documents:versions:create', id, label),
  listDocumentVersions: (id) => ipcRenderer.invoke('documents:versions:list', id),
  getDocumentVersion: (id) => ipcRenderer.invoke('documents:versions:get', id),
  restoreDocumentVersion: (id) => ipcRenderer.invoke('documents:versions:restore', id),
  importOfficeDocument: () => ipcRenderer.invoke('files:import-office'),
  exportDocumentFile: (payload) => ipcRenderer.invoke('files:export', payload),
};

contextBridge.exposeInMainWorld('api', api);
