// Contrato entre la interfaz (renderer) y el proceso principal (IPC).
export type TemplateKey = 'story' | 'srs' | 'blank';

export interface WorkspaceInfo {
  id: string;
  name: string;
  template: string | null;
}

export interface TypeInfo {
  id: string;
  key: string;
  name: string;
  icon: string | null;
  color: string | null;
  count: number;
  parentTypeId?: string | null;
}

export interface EntityInfo {
  id: string;
  workspaceId: string;
  typeId: string;
  typeName: string;
  title: string;
  code?: string | null;
  data: Record<string, unknown>;
  parentId: string | null;
  updatedAt: string;
}

export interface DocumentInfo {
  id: string;
  title: string;
  updatedAt: string;
  wordCount: number;
}

export interface DocumentFull extends DocumentInfo {
  content: string; // JSON de TipTap serializado
}

export interface DocumentVersionInfo {
  id: string;
  documentId: string;
  label: string | null;
  createdAt: string;
}

export interface Api {
  listWorkspaces(): Promise<WorkspaceInfo[]>;
  createWorkspace(name: string, template: TemplateKey): Promise<WorkspaceInfo>;
  deleteWorkspace(id: string): Promise<void>;
  listTypes(workspaceId: string): Promise<TypeInfo[]>;
  listEntities(workspaceId: string, typeId?: string): Promise<EntityInfo[]>;
  createEntity(workspaceId: string, typeId: string, title: string, data?: Record<string, unknown>, parentId?: string | null): Promise<EntityInfo>;
  updateEntity(id: string, title: string, data: Record<string, unknown>, parentId?: string | null): Promise<void>;
  deleteEntity(id: string): Promise<void>;

  listDocuments(workspaceId: string): Promise<DocumentInfo[]>;
  createDocument(workspaceId: string, title: string): Promise<DocumentFull>;
  renameDocument(id: string, title: string): Promise<void>;
  deleteDocument(id: string): Promise<void>;
  getDocument(id: string): Promise<DocumentFull | null>;
  saveDocument(id: string, title: string, content: string): Promise<void>;
  createDocumentVersion(id: string, label?: string): Promise<DocumentVersionInfo>;
  listDocumentVersions(id: string): Promise<DocumentVersionInfo[]>;
  getDocumentVersion(id: string): Promise<{ id: string; content: string; label: string | null; createdAt: string } | null>;
  restoreDocumentVersion(versionId: string): Promise<void>;
  importOfficeDocument(): Promise<{ title: string; html: string } | null>;
  exportDocumentFile(payload: { title: string; format: 'html' | 'md' | 'txt' | 'docx' | 'odt' | 'pdf'; html: string; css?: string }): Promise<boolean>;
}
