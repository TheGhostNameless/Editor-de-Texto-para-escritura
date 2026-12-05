import './LibrarySidebar.css';
import type { DocumentInfo, WorkspaceInfo } from '../../core/api';

export type SidebarSection = 'editor' | 'world' | 'srs';
export type LibraryNode =
  | 'documents'
  | 'chapters'
  | 'characters'
  | 'species'
  | 'glossary'
  | 'powers'
  | 'places'
  | 'groups'
  | 'events'
  | 'connections';

const libraryNodeLabels: Record<LibraryNode, string> = {
  documents: 'Documentos',
  chapters: 'Capítulos',
  characters: 'Personajes',
  species: 'Especies',
  glossary: 'Glosario',
  powers: 'Poderes y reglas',
  places: 'Lugares',
  groups: 'Grupos',
  events: 'Eventos',
  connections: 'Conexiones (grafo)',
};

interface LibrarySidebarProps {
  workspace: WorkspaceInfo;
  workspaces: WorkspaceInfo[];
  documents: DocumentInfo[];
  activeDocumentId: string;
  section: SidebarSection;
  activeNode: LibraryNode;
  expanded: Record<string, boolean>;
  menuOpen: boolean;
  documentMenuOpen: string | null;
  error: string | null;
  onToggleProjectMenu: () => void;
  onOpenWorkspace: (workspace: WorkspaceInfo) => void;
  onCreateProject: () => void;
  onDeleteProject: () => void;
  onNewDocument: () => void;
  onToggleTree: (key: string) => void;
  onNavigateNode: (node: LibraryNode) => void;
  onSelectDocument: (id: string) => void;
  onToggleDocumentMenu: (id: string) => void;
  onRenameDocument: (id: string) => void;
  onRemoveDocument: (id: string) => void;
}

export function LibrarySidebar({
  workspace,
  workspaces,
  documents,
  activeDocumentId,
  section,
  activeNode,
  expanded,
  menuOpen,
  documentMenuOpen,
  error,
  onToggleProjectMenu,
  onOpenWorkspace,
  onCreateProject,
  onDeleteProject,
  onNewDocument,
  onToggleTree,
  onNavigateNode,
  onSelectDocument,
  onToggleDocumentMenu,
  onRenameDocument,
  onRemoveDocument,
}: LibrarySidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <div className="project-menu-wrap">
          <button className="sidebar-title project-menu-trigger" onClick={onToggleProjectMenu}>
            {workspace.name} <span>⌄</span>
          </button>
          {menuOpen && (
            <div className="project-menu">
              <div className="menu-caption">PROYECTOS</div>
              {workspaces.map((item) => (
                <button
                  key={item.id}
                  className="menu-item"
                  onClick={() => onOpenWorkspace(item)}
                >
                  {item.name}{item.id === workspace.id ? ' ✓' : ''}
                </button>
              ))}
              <div className="menu-divider" />
              <button className="menu-item" onClick={onCreateProject}>+ Nuevo proyecto</button>
              <button className="menu-item danger-text" onClick={onDeleteProject}>
                Eliminar proyecto…
              </button>
            </div>
          )}
        </div>
        <button className="btn-add" onClick={onNewDocument} title="Nuevo documento">+</button>
      </div>

      <nav className="library-tree">
        <button className="tree-row tree-root" onClick={() => onToggleTree('library')}>
          <span className="tree-chevron">{expanded.library ? '▾' : '▸'}</span>
          <span>Biblioteca</span>
        </button>
        {expanded.library && (
          <div className="tree-branch">
            <button className="tree-row tree-project" onClick={() => onToggleTree('project')}>
              <span className="tree-chevron">{expanded.project ? '▾' : '▸'}</span>
              <span>{workspace.name}</span>
            </button>
            {expanded.project && (
              <div className="tree-branch">
                <button className="tree-row tree-group" onClick={() => onToggleTree('stories')}>
                  <span className="tree-chevron">{expanded.stories ? '▾' : '▸'}</span>
                  <span>Historias</span>
                </button>
                {expanded.stories && (
                  <div className="tree-branch">
                    <button
                      className={`tree-row tree-leaf${activeNode === 'chapters' ? ' selected' : ''}`}
                      onClick={() => onNavigateNode('chapters')}
                    >
                      Capítulos <small>{documents.length}</small>
                    </button>
                  </div>
                )}

                <button className="tree-row tree-group" onClick={() => onToggleTree('world')}>
                  <span className="tree-chevron">{expanded.world ? '▾' : '▸'}</span>
                  <span>El mundo</span>
                </button>
                {expanded.world && (
                  <div className="tree-branch">
                    <button className="tree-row tree-group" onClick={() => onToggleTree('characters')}>
                      <span className="tree-chevron">{expanded.characters ? '▾' : '▸'}</span>
                      <span>Personajes</span>
                    </button>
                    {expanded.characters && (
                      <div className="tree-branch">
                        <button
                          className={`tree-row tree-leaf${activeNode === 'characters' ? ' selected' : ''}`}
                          onClick={() => onNavigateNode('characters')}
                        >Personajes</button>
                        <button
                          className={`tree-row tree-leaf${activeNode === 'species' ? ' selected' : ''}`}
                          onClick={() => onNavigateNode('species')}
                        >Especies</button>
                      </div>
                    )}
                    <button className="tree-row tree-group" onClick={() => onToggleTree('glossary')}>
                      <span className="tree-chevron">{expanded.glossary ? '▾' : '▸'}</span>
                      <span>Glosario</span>
                    </button>
                    {expanded.glossary && (
                      <div className="tree-branch">
                        <button
                          className={`tree-row tree-leaf${activeNode === 'glossary' ? ' selected' : ''}`}
                          onClick={() => onNavigateNode('glossary')}
                        >Glosario</button>
                        <button
                          className={`tree-row tree-leaf${activeNode === 'powers' ? ' selected' : ''}`}
                          onClick={() => onNavigateNode('powers')}
                        >Poderes y reglas</button>
                      </div>
                    )}
                    {(['places', 'groups', 'events', 'connections'] as LibraryNode[]).map((node) => (
                      <button
                        key={node}
                        className={`tree-row tree-leaf${activeNode === node ? ' selected' : ''}`}
                        onClick={() => onNavigateNode(node)}
                      >
                        {libraryNodeLabels[node]}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  className={`tree-row tree-leaf${activeNode === 'documents' ? ' selected' : ''}`}
                  onClick={() => onNavigateNode('documents')}
                >
                  Documentos <small>{documents.length}</small>
                </button>
              </div>
            )}
          </div>
        )}
      </nav>

      {section === 'editor' && (
        <nav className="doc-list">
          {documents.map((document) => (
            <div
              className={`doc-row${document.id === activeDocumentId ? ' active' : ''}`}
              key={document.id}
            >
              <button
                className="doc-item"
                onClick={() => onSelectDocument(document.id)}
                title={document.title}
              >
                {document.title.trim() || 'Sin título'}
              </button>
              <div className="doc-menu-wrap">
                <button
                  className="doc-menu-trigger"
                  title="Opciones del documento"
                  aria-label={`Opciones de ${document.title || 'Sin título'}`}
                  onClick={() => onToggleDocumentMenu(document.id)}
                >
                  ⋯
                </button>
                {documentMenuOpen === document.id && (
                  <div className="doc-context-menu">
                    <button onClick={() => onRenameDocument(document.id)}>Cambiar nombre</button>
                    <button className="danger-text" onClick={() => onRemoveDocument(document.id)}>
                      Eliminar documento
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </nav>
      )}
      {error && <p className="sidebar-error">{error}</p>}
    </aside>
  );
}
