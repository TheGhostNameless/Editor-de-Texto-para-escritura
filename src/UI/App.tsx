import './shell/App.css';
import { useEffect, useState } from 'react';
import type { DocumentInfo, TemplateKey, WorkspaceInfo } from '../core/api';
import { useView } from './context/ViewContext';
import { LibrarySidebar, type LibraryNode, type SidebarSection } from './components/LibrarySidebar';
import { DocumentEditor } from './pages/DocumentEditor';
import { WorldPage } from './pages/WorldPage';
import { SRSPage } from './pages/SRSPage';

export function App() {
  const { focusMode, exitFocus } = useView();
  const [workspaces, setWorkspaces] = useState<WorkspaceInfo[]>([]);
  const [workspace, setWorkspace] = useState<WorkspaceInfo | null>(null);
  const [docs, setDocs] = useState<DocumentInfo[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [section, setSection] = useState<SidebarSection>('editor');
  const [activeNode, setActiveNode] = useState<LibraryNode>('documents');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    library: true,
    project: true,
    stories: true,
    world: true,
    characters: true,
    glossary: true,
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [documentMenuOpen, setDocumentMenuOpen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function openWorkspace(ws: WorkspaceInfo) {
    const list = await window.api.listDocuments(ws.id);
    let nextDocs = list;
    if (!nextDocs.length) {
      const document = await window.api.createDocument(ws.id, 'Sin título');
      nextDocs = [{
        id: document.id,
        title: document.title,
        updatedAt: document.updatedAt,
        wordCount: document.wordCount,
      }];
    }
    setWorkspace(ws);
    setDocs(nextDocs);
    setActiveId(nextDocs[0].id);
    setSection('editor');
    setActiveNode('documents');
  }

  useEffect(() => {
    (async () => {
      try {
        const all = await window.api.listWorkspaces();
        const initialWorkspace = all[0] ?? await window.api.createWorkspace('Mi proyecto', 'blank');
        setWorkspaces(all.length ? all : [initialWorkspace]);
        await openWorkspace(initialWorkspace);
      } catch (cause) {
        setError(String(cause));
      }
    })();
  }, []);

  async function newDocument() {
    if (!workspace) return;
    const document = await window.api.createDocument(workspace.id, 'Sin título');
    setDocs((previous) => [{
      id: document.id,
      title: document.title,
      updatedAt: document.updatedAt,
      wordCount: document.wordCount,
    }, ...previous]);
    setActiveId(document.id);
    setSection('editor');
  }

  function navigateNode(node: LibraryNode) {
    setActiveNode(node);
    if (node === 'documents' || node === 'chapters') {
      setSection('editor');
      return;
    }
    setSection('world');
  }

  function toggleTree(key: string) {
    setExpanded((previous) => ({ ...previous, [key]: !previous[key] }));
  }

  function handleTitleChange(id: string, title: string) {
    setDocs((previous) => previous.map((document) =>
      document.id === id ? { ...document, title } : document,
    ));
  }

  async function renameDocument(id: string) {
    const current = docs.find((document) => document.id === id);
    if (!current) return;
    const nextTitle = window.prompt('Nuevo nombre del documento:', current.title)?.trim();
    if (!nextTitle || nextTitle === current.title) {
      setDocumentMenuOpen(null);
      return;
    }
    try {
      await window.api.renameDocument(id, nextTitle);
      setDocs((previous) => previous.map((document) =>
        document.id === id ? { ...document, title: nextTitle } : document,
      ));
      setDocumentMenuOpen(null);
      setError(null);
    } catch (cause) {
      setError(String(cause));
    }
  }

  async function removeDocument(id: string) {
    const target = docs.find((document) => document.id === id);
    if (!target) return;
    const confirmed = window.confirm(
      `¿Eliminar el documento «${target.title || 'Sin título'}»?\n\nTambién se eliminará su historial de versiones. Esta acción no se puede deshacer.`,
    );
    if (!confirmed) {
      setDocumentMenuOpen(null);
      return;
    }
    try {
      await window.api.deleteDocument(id);
      const remaining = docs.filter((document) => document.id !== id);
      if (remaining.length) {
        setDocs(remaining);
        if (activeId === id) setActiveId(remaining[0].id);
      } else if (workspace) {
        const fresh = await window.api.createDocument(workspace.id, 'Sin título');
        const next = [{
          id: fresh.id,
          title: fresh.title,
          updatedAt: fresh.updatedAt,
          wordCount: fresh.wordCount,
        }];
        setDocs(next);
        setActiveId(fresh.id);
      }
      setDocumentMenuOpen(null);
      setError(null);
    } catch (cause) {
      setError(String(cause));
    }
  }

  async function createProject() {
    const name = window.prompt('Nombre del nuevo proyecto:')?.trim();
    if (!name) return;
    const rawTemplate = window.prompt(
      'Plantilla: story (Historia), srs (SRS) o blank (En blanco):',
      'story',
    )?.trim().toLowerCase();
    if (!rawTemplate) return;
    if (!['story', 'srs', 'blank'].includes(rawTemplate)) {
      setError('Plantilla no válida.');
      return;
    }
    try {
      const newWorkspace = await window.api.createWorkspace(name, rawTemplate as TemplateKey);
      setWorkspaces((previous) => [...previous, newWorkspace]);
      await openWorkspace(newWorkspace);
      setMenuOpen(false);
      setError(null);
    } catch (cause) {
      setError(String(cause));
    }
  }

  async function deleteCurrentProject() {
    if (!workspace) return;
    const confirmed = window.confirm(
      `¿Eliminar definitivamente el proyecto «${workspace.name}»?\n\nSe borrarán sus documentos, entidades, conexiones y estadísticas. Esta acción no se puede deshacer.`,
    );
    if (!confirmed) return;
    try {
      await window.api.deleteWorkspace(workspace.id);
      const remaining = workspaces.filter((item) => item.id !== workspace.id);
      if (remaining.length) {
        setWorkspaces(remaining);
        await openWorkspace(remaining[0]);
      } else {
        const freshWorkspace = await window.api.createWorkspace('Mi proyecto', 'blank');
        setWorkspaces([freshWorkspace]);
        await openWorkspace(freshWorkspace);
      }
      setMenuOpen(false);
      setError(null);
    } catch (cause) {
      setError(String(cause));
    }
  }

  if (error && !workspace) {
    return <div className="center muted">Error al iniciar: {error}</div>;
  }
  if (!workspace || !activeId) {
    return <div className="center muted">Cargando…</div>;
  }

  const activeDocument = docs.find((document) => document.id === activeId);

  return (
    <div className={`app${focusMode ? ' focus' : ''}`}>
      <LibrarySidebar
        workspace={workspace}
        workspaces={workspaces}
        documents={docs}
        activeDocumentId={activeId}
        section={section}
        activeNode={activeNode}
        expanded={expanded}
        menuOpen={menuOpen}
        documentMenuOpen={documentMenuOpen}
        error={error}
        onToggleProjectMenu={() => setMenuOpen((open) => !open)}
        onOpenWorkspace={(selectedWorkspace) => {
          void openWorkspace(selectedWorkspace).then(() => setMenuOpen(false));
        }}
        onCreateProject={() => void createProject()}
        onDeleteProject={() => void deleteCurrentProject()}
        onNewDocument={() => void newDocument()}
        onToggleTree={toggleTree}
        onNavigateNode={navigateNode}
        onSelectDocument={(id) => {
          setActiveId(id);
          setDocumentMenuOpen(null);
        }}
        onToggleDocumentMenu={(id) => setDocumentMenuOpen((open) => open === id ? null : id)}
        onRenameDocument={(id) => void renameDocument(id)}
        onRemoveDocument={(id) => void removeDocument(id)}
      />
      <main className="main">
        {section === 'editor' ? (
          <DocumentEditor
            documentId={activeId}
            documentTitle={activeDocument?.title}
            onTitleChange={handleTitleChange}
          />
        ) : section === 'world' ? (
          <WorldPage workspaceId={workspace.id} activeNode={activeNode} />
        ) : (
          <SRSPage workspaceId={workspace.id} />
        )}
      </main>
      {focusMode && (
        <button className="focus-exit" onClick={exitFocus}>
          Salir del enfoque · Esc
        </button>
      )}
    </div>
  );
}
