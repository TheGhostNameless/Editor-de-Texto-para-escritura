import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type { EntityInfo, TypeInfo } from '../../core/api';

type RequirementKind = 'functional' | 'nonfunctional';
type RequirementForm = { title: string; description: string; priority: string; status: string; category: string; acceptance: string; source: string };
const EMPTY: RequirementForm = { title: '', description: '', priority: 'Media', status: 'Borrador', category: 'Rendimiento', acceptance: '', source: '' };
const text = (value: unknown) => typeof value === 'string' ? value : '';

export function SRSPage({ workspaceId }: { workspaceId: string }) {
  const [types, setTypes] = useState<TypeInfo[]>([]);
  const [entities, setEntities] = useState<EntityInfo[]>([]);
  const [kind, setKind] = useState<'all' | RequirementKind>('all');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<EntityInfo | null>(null);
  const [form, setForm] = useState<RequirementForm>(EMPTY);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [indexMessage, setIndexMessage] = useState('');

  async function refresh() {
    try {
      const [nextTypes, nextEntities] = await Promise.all([window.api.listTypes(workspaceId), window.api.listEntities(workspaceId)]);
      setTypes(nextTypes); setEntities(nextEntities); setError('');
    } catch (e) { setError(String(e)); }
  }
  useEffect(() => { void refresh(); }, [workspaceId]);

  const functionalType = types.find((t) => t.key === 'functional');
  const nonfunctionalType = types.find((t) => t.key === 'nonfunctional');
  const requirementEntities = useMemo(() => entities.filter((entity) => entity.typeId === functionalType?.id || entity.typeId === nonfunctionalType?.id), [entities, functionalType?.id, nonfunctionalType?.id]);
  const visible = useMemo(() => requirementEntities.filter((entity) => {
    const entityKind = entity.typeId === functionalType?.id ? 'functional' : 'nonfunctional';
    const matchesKind = kind === 'all' || kind === entityKind;
    const haystack = `${entity.code ?? ''} ${entity.title} ${text(entity.data.description)} ${text(entity.data.source)}`.toLocaleLowerCase();
    return matchesKind && haystack.includes(query.toLocaleLowerCase());
  }).sort((a, b) => (a.code ?? '').localeCompare(b.code ?? '', 'es', { numeric: true })), [requirementEntities, kind, query, functionalType?.id]);

  function openCreate() {
    setEditing(null); setForm(EMPTY); setModalOpen(true); setError('');
  }
  function openEdit(entity: EntityInfo) {
    setEditing(entity);
    setForm({ title: entity.title, description: text(entity.data.description), priority: text(entity.data.priority) || 'Media', status: text(entity.data.status) || 'Borrador', category: text(entity.data.category) || 'Rendimiento', acceptance: text(entity.data.acceptance), source: text(entity.data.source) });
    setModalOpen(true); setError('');
  }
  async function saveRequirement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = form.title.trim();
    if (!title) { setError('Escribe el nombre del requisito.'); return; }
    const typeId = editing?.typeId ?? (kind === 'nonfunctional' ? nonfunctionalType?.id : functionalType?.id);
    if (!typeId) { setError('La plantilla no contiene el tipo de requisito seleccionado.'); return; }
    const data = { description: form.description.trim(), priority: form.priority, status: form.status, category: form.category, acceptance: form.acceptance.trim(), source: form.source.trim() };
    setBusy(true);
    try {
      if (editing) await window.api.updateEntity(editing.id, title, { ...editing.data, ...data }, editing.parentId);
      else await window.api.createEntity(workspaceId, typeId, title, data);
      setModalOpen(false); await refresh();
    } catch (e) { setError(String(e)); }
    finally { setBusy(false); }
  }
  async function removeRequirement(entity: EntityInfo) {
    if (!window.confirm(`¿Eliminar ${entity.code ?? 'este requisito'}: «${entity.title}»?`)) return;
    try { await window.api.deleteEntity(entity.id); await refresh(); }
    catch (e) { setError(String(e)); }
  }

  const indexText = useMemo(() => {
    const lines = ['# Índice de requisitos', '', '## Requisitos funcionales'];
    const functional = requirementEntities.filter((e) => e.typeId === functionalType?.id).sort((a, b) => (a.code ?? '').localeCompare(b.code ?? '', 'es', { numeric: true }));
    const nonfunctional = requirementEntities.filter((e) => e.typeId === nonfunctionalType?.id).sort((a, b) => (a.code ?? '').localeCompare(b.code ?? '', 'es', { numeric: true }));
    lines.push(...(functional.length ? functional.map((e) => `- **${e.code ?? 'RF'}** — ${e.title}`) : ['- Sin requisitos registrados.']));
    lines.push('', '## Requisitos no funcionales', ...(nonfunctional.length ? nonfunctional.map((e) => `- **${e.code ?? 'RNF'}** — ${e.title}`) : ['- Sin requisitos registrados.']));
    return lines.join('\n');
  }, [requirementEntities, functionalType?.id, nonfunctionalType?.id]);

  async function createIndexDocument() {
    try {
      const created = await window.api.createDocument(workspaceId, 'Índice de requisitos');
      const paragraphs = indexText.split('\n').map((line) => {
        if (line.startsWith('# ')) return { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: line.slice(2) }] };
        if (line.startsWith('## ')) return { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: line.slice(3) }] };
        if (line.startsWith('- ')) return { type: 'paragraph', content: [{ type: 'text', text: line.slice(2).replace(/\*\*/g, '') }] };
        return { type: 'paragraph' };
      });
      await window.api.saveDocument(created.id, 'Índice de requisitos', JSON.stringify({ type: 'doc', content: paragraphs }));
      setIndexMessage('Se creó «Índice de requisitos» en Documentos. Vuelve a generarlo cuando cambie la lista.');
    } catch (e) { setError(String(e)); }
  }
  async function copyIndex() {
    try { await navigator.clipboard.writeText(indexText); setIndexMessage('Índice copiado en formato Markdown.'); }
    catch { setIndexMessage('No se pudo acceder al portapapeles.'); }
  }

  return <section className="srs-page">
    <header className="srs-header">
      <div><span className="srs-eyebrow">ESPECIFICACIÓN DE REQUISITOS</span><h1>Gestión SRS</h1><p>Organiza requisitos, registra sus atributos y genera un índice a partir de los datos del proyecto.</p></div>
      <button className="primary-btn" onClick={openCreate} disabled={!functionalType || !nonfunctionalType}>+ Nuevo requisito</button>
    </header>
    <div className="srs-stats">
      <article><strong>{requirementEntities.length}</strong><span>Requisitos totales</span></article>
      <article><strong>{requirementEntities.filter((e) => e.typeId === functionalType?.id).length}</strong><span>Funcionales</span></article>
      <article><strong>{requirementEntities.filter((e) => e.typeId === nonfunctionalType?.id).length}</strong><span>No funcionales</span></article>
      <article><strong>{requirementEntities.filter((e) => text(e.data.status) === 'Aprobado').length}</strong><span>Aprobados</span></article>
    </div>
    <section className="srs-section">
      <div className="srs-section-head"><div><h2>Matriz de requisitos</h2><p>Los identificadores RF y RNF se asignan automáticamente.</p></div>
        <div className="srs-tools"><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar requisito…" aria-label="Buscar requisito" /><button className="secondary-btn" onClick={copyIndex}>Copiar índice</button><button className="secondary-btn" onClick={() => void createIndexDocument()}>Crear índice en documentos</button></div>
      </div>
      <div className="srs-filters"><button className={kind === 'all' ? 'filter-chip selected' : 'filter-chip'} onClick={() => setKind('all')}>Todos</button><button className={kind === 'functional' ? 'filter-chip selected' : 'filter-chip'} onClick={() => setKind('functional')}>Funcionales</button><button className={kind === 'nonfunctional' ? 'filter-chip selected' : 'filter-chip'} onClick={() => setKind('nonfunctional')}>No funcionales</button></div>
      {error && <p className="error-message">{error}</p>}
      {visible.length ? <div className="srs-table-wrap"><table className="srs-table"><thead><tr><th>ID</th><th>Requisito</th><th>Descripción</th><th>Prioridad</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{visible.map((entity) => <tr key={entity.id}><td><code>{entity.code ?? '—'}</code></td><td><strong>{entity.title}</strong><small>{entity.typeId === functionalType?.id ? 'Funcional' : 'No funcional'}</small></td><td>{text(entity.data.description) || '—'}</td><td><span className={`srs-pill priority-${text(entity.data.priority).toLowerCase()}`}>{text(entity.data.priority) || '—'}</span></td><td><span className="srs-pill">{text(entity.data.status) || 'Borrador'}</span></td><td><div className="srs-row-actions"><button onClick={() => openEdit(entity)}>Editar</button><button className="danger-text" onClick={() => void removeRequirement(entity)}>Eliminar</button></div></td></tr>)}</tbody></table></div> : <div className="srs-empty"><strong>No hay requisitos que mostrar.</strong><span>Crea el primero con «Nuevo requisito».</span></div>}
      {indexMessage && <p className="srs-feedback">{indexMessage}</p>}
    </section>
    <section className="srs-section srs-index"><div><h2>Índice automático</h2><p>Vista previa generada directamente desde la matriz de requisitos.</p></div><pre>{indexText}</pre></section>
    {modalOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }}><form className="srs-modal" onSubmit={(e) => void saveRequirement(e)}>
      <header><div><h2>{editing ? 'Editar requisito' : 'Nuevo requisito'}</h2><p>Los campos se almacenan como datos estructurados del proyecto.</p></div><button type="button" onClick={() => setModalOpen(false)}>✕</button></header>
      {!editing && <label>Tipo<select value={kind === 'nonfunctional' ? 'nonfunctional' : 'functional'} onChange={(e) => setKind(e.target.value as RequirementKind)}><option value="functional">Requisito funcional (RF)</option><option value="nonfunctional">Requisito no funcional (RNF)</option></select></label>}
      <label>Nombre<input autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ej. El sistema permitirá iniciar sesión" required maxLength={200} /></label>
      <label>Descripción<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe el comportamiento o la condición requerida." rows={3} /></label>
      <div className="srs-form-grid"><label>Prioridad<select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}><option>Alta</option><option>Media</option><option>Baja</option></select></label><label>Estado<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>Borrador</option><option>Aprobado</option><option>Implementado</option></select></label></div>
      {(editing ? editing.typeId === nonfunctionalType?.id : kind === 'nonfunctional') && <label>Categoría<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option>Rendimiento</option><option>Seguridad</option><option>Usabilidad</option><option>Disponibilidad</option></select></label>}
      <label>Criterios de aceptación<textarea value={form.acceptance} onChange={(e) => setForm({ ...form, acceptance: e.target.value })} rows={3} placeholder="¿Cómo se comprobará que se cumple?" /></label>
      <label>Fuente / referencia<input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} placeholder="Entrevista, documento, norma…" /></label>
      <footer><button type="button" className="secondary-btn" onClick={() => setModalOpen(false)}>Cancelar</button><button type="submit" className="primary-btn" disabled={busy}>{busy ? 'Guardando…' : 'Guardar requisito'}</button></footer>
    </form></div>}
  </section>;
}
