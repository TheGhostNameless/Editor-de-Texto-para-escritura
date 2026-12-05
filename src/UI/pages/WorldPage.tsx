import { useEffect, useState } from 'react';
import type { EntityInfo, TypeInfo } from '../../core/api';

type WorldNode = 'characters' | 'species' | 'glossary' | 'powers' | 'places' | 'groups' | 'events' | 'connections' | 'documents' | 'chapters';
const nodeLabels: Record<WorldNode, string> = { characters: 'Personajes', species: 'Especies', glossary: 'Glosario', powers: 'Poderes y reglas', places: 'Lugares', groups: 'Grupos', events: 'Eventos', connections: 'Conexiones', documents: 'Documentos', chapters: 'Capítulos' };
const nodeTypeNames: Partial<Record<WorldNode, string[]>> = { characters: ['Personajes'], species: ['Especies'], glossary: ['Glosario'], powers: ['Poderes y reglas', 'Poderes', 'Reglas'], places: ['Lugares'], groups: ['Grupos'], events: ['Eventos'] };
export function WorldPage({ workspaceId, activeNode = 'characters' }: { workspaceId: string; activeNode?: WorldNode }) {
  const [types, setTypes] = useState<TypeInfo[]>([]);
  const [entities, setEntities] = useState<EntityInfo[]>([]);
  const [selectedType, setSelectedType] = useState('all');
  useEffect(() => {
    if (activeNode === 'connections' || activeNode === 'documents' || activeNode === 'chapters') return;
    const names = nodeTypeNames[activeNode] ?? [];
    const match = types.find((type) => names.some((name) => type.name.toLocaleLowerCase() === name.toLocaleLowerCase()));
    setSelectedType(match?.id ?? 'all');
  }, [activeNode, types]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function refresh() {
    try {
      const [nextTypes, nextEntities] = await Promise.all([
        window.api.listTypes(workspaceId), window.api.listEntities(workspaceId),
      ]);
      setTypes(nextTypes); setEntities(nextEntities);
      if (selectedType !== 'all' && !nextTypes.some((t) => t.id === selectedType)) setSelectedType('all');
      setError('');
    } catch (e) { setError(String(e)); }
  }
  useEffect(() => { void refresh(); }, [workspaceId]);

  const visible = selectedType === 'all' ? entities : entities.filter((e) => e.typeId === selectedType);
  async function addEntity() {
    if (!types.length || busy) return;
    const typeId = selectedType === 'all' ? types[0].id : selectedType;
    const type = types.find((t) => t.id === typeId);
    const title = window.prompt(`Nombre de ${type?.name ?? 'la entidad'}:`)?.trim();
    if (!title) return;
    const parentChoices = entities;
    let parentId: string | null = null;
    if (parentChoices.length) {
      const parentTitle = window.prompt('Entidad superior (escribe su nombre exacto) o deja vacío:')?.trim();
      if (parentTitle) parentId = parentChoices.find((e) => e.title.toLocaleLowerCase() === parentTitle.toLocaleLowerCase())?.id ?? null;
      if (parentTitle && !parentId) { setError('No se encontró esa entidad superior.'); return; }
    }
    setBusy(true);
    try { await window.api.createEntity(workspaceId, typeId, title, {}, parentId); await refresh(); }
    catch (e) { setError(String(e)); }
    finally { setBusy(false); }
  }
  async function editEntity(entity: EntityInfo) {
    const title = window.prompt('Nombre de la entidad:', entity.title)?.trim();
    if (!title || title === entity.title) return;
    try { await window.api.updateEntity(entity.id, title, entity.data, entity.parentId); await refresh(); }
    catch (e) { setError(String(e)); }
  }
  async function removeEntity(entity: EntityInfo) {
    if (!window.confirm(`¿Eliminar «${entity.title}»? También se eliminarán sus conexiones y menciones.`)) return;
    try { await window.api.deleteEntity(entity.id); await refresh(); }
    catch (e) { setError(String(e)); }
  }

  if (activeNode === 'connections') return <section className="world-page"><header className="world-header"><div><h1>Conexiones</h1><p>Vista de relaciones entre personajes, lugares, grupos y otros elementos.</p></div></header><div className="world-placeholder"><strong>Grafo de conexiones</strong><p>La navegación ya está preparada. La visualización y edición del grafo se desarrollarán en la siguiente iteración de «El mundo».</p></div></section>;

  return <section className="world-page">
    <header className="world-header">
      <div><h1>{nodeLabels[activeNode]}</h1><p>Contenido de {nodeLabels[activeNode].toLocaleLowerCase()} del proyecto.</p></div>
      <button className="primary-btn" onClick={() => void addEntity()} disabled={!types.length || busy}>+ Nueva entidad</button>
    </header>
    <div className="world-filters">
      <button className={selectedType === 'all' ? 'filter-chip selected' : 'filter-chip'} onClick={() => setSelectedType('all')}>Todas · {entities.length}</button>
      {types.map((type) => <button key={type.id} className={selectedType === type.id ? 'filter-chip selected' : 'filter-chip'} onClick={() => setSelectedType(type.id)}>{type.name} · {type.count}</button>)}
    </div>
    {error && <p className="error-message">{error}</p>}
    {!types.length && <p className="empty-world">Esta plantilla no tiene tipos de entidades.</p>}
    {visible.length ? <div className="entity-grid">{visible.map((entity) => <article className="entity-card" key={entity.id}>
      <span className="entity-type">{entity.typeName}</span><h3>{entity.title}</h3>
      {entity.parentId && <small>Elemento jerárquico</small>}
      <div className="entity-actions"><button onClick={() => void editEntity(entity)}>Renombrar</button><button className="danger-text" onClick={() => void removeEntity(entity)}>Eliminar</button></div>
    </article>)}</div> : types.length > 0 && <p className="empty-world">Todavía no hay entidades en esta sección.</p>}
  </section>;
}
