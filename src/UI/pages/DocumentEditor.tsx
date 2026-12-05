import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { JSONContent } from '@tiptap/react';
import { Editor } from '../editor/Editor';
import { HistoryPanel } from './HistoryPanel';

const EMPTY_DOC: JSONContent = { type: 'doc', content: [{ type: 'paragraph' }] };
function parseContent(raw: string): JSONContent {
  try { const parsed = JSON.parse(raw) as JSONContent; return parsed && parsed.type === 'doc' ? parsed : EMPTY_DOC; }
  catch { return EMPTY_DOC; }
}
interface LoadedDoc { id: string; title: string; content: JSONContent; }
interface Pending { title: string; content: JSONContent; }
interface Props { documentId: string; documentTitle?: string; onTitleChange: (id: string, title: string) => void; }
interface DesignSettings { fontFamily: string; fontSize: string; color: string; background: string; lineHeight: string; maxWidth: string; customCss: string; }
const DEFAULT_DESIGN: DesignSettings = { fontFamily: 'Georgia, serif', fontSize: '18px', color: '', background: '', lineHeight: '1.7', maxWidth: '820px', customCss: '' };
function safeCss(css: string) {
  return css.replace(/@import[^;]+;?/gi, '').replace(/expression\s*\(/gi, '').replace(/url\s*\([^)]*\)/gi, '').replace(/<\/style/gi, '');
}
function buildScopedCss(css: string) {
  const safe = safeCss(css);
  return safe.replace(/([^{}]+)\{/g, (rule, selector: string) => {
    const trimmed = selector.trim();
    if (!trimmed || trimmed.startsWith('@')) return `${trimmed}{`;
    const scoped = trimmed.split(',').map((part) => {
      const value = part.trim();
      return value.startsWith('.yruama-document') ? value : `.yruama-document ${value}`;
    }).join(', ');
    return `${scoped}{`;
  });
}

export function DocumentEditor({ documentId, documentTitle, onTitleChange }: Props) {
  const [doc, setDoc] = useState<LoadedDoc | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  useEffect(() => {
    let cancelled = false; setDoc(null);
    window.api.getDocument(documentId).then((d) => { if (!cancelled && d) setDoc({ id: d.id, title: d.title, content: parseContent(d.content) }); });
    return () => { cancelled = true; };
  }, [documentId, reloadKey]);
  if (!doc) return <div className="center muted">Cargando documento…</div>;
  return <LoadedEditor key={`${doc.id}-${reloadKey}`} doc={doc} externalTitle={documentTitle} onTitleChange={onTitleChange} onRestore={() => setReloadKey((value) => value + 1)} />;
}

function LoadedEditor({ doc, externalTitle, onTitleChange, onRestore }: {
  doc: LoadedDoc; externalTitle?: string; onTitleChange: Props['onTitleChange']; onRestore: () => void;
}) {
  const [title, setTitle] = useState(doc.title);
  const titleRef = useRef(doc.title);
  const contentRef = useRef(doc.content);
  const [pending, setPending] = useState<Pending | null>(null);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [designOpen, setDesignOpen] = useState(false);
  const [design, setDesign] = useState<DesignSettings>(() => {
    try { return { ...DEFAULT_DESIGN, ...JSON.parse(localStorage.getItem(`yruama:design:${doc.id}`) ?? '{}') }; }
    catch { return DEFAULT_DESIGN; }
  });
  const [html, setHtml] = useState('<p></p>');
  const [importedHtml, setImportedHtml] = useState<string | null>(null);
  const [importError, setImportError] = useState('');
  const [exportMessage, setExportMessage] = useState('');
  const pendingRef = useRef<Pending | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  pendingRef.current = pending;

  useEffect(() => {
    if (externalTitle === undefined || externalTitle === titleRef.current) return;
    setTitle(externalTitle); titleRef.current = externalTitle;
    setPending((current) => current ? { ...current, title: externalTitle } : null);
  }, [externalTitle]);
  useEffect(() => { localStorage.setItem(`yruama:design:${doc.id}`, JSON.stringify(design)); }, [doc.id, design]);

  async function save(value: Pending, createVersion = false) {
    if (timerRef.current) clearTimeout(timerRef.current); timerRef.current = null; setStatus('saving');
    try {
      await window.api.saveDocument(doc.id, value.title, JSON.stringify(value.content));
      if (createVersion) await window.api.createDocumentVersion(doc.id, 'Guardado manual');
      if (pendingRef.current === value) { pendingRef.current = null; setPending(null); }
      setStatus('saved');
    } catch (error) { console.error('No se pudo guardar el documento:', error); setStatus('error'); }
  }
  async function saveVersion() {
    const value = pendingRef.current;
    if (value) await save(value, true);
    else { try { await window.api.createDocumentVersion(doc.id, 'Punto de restauración'); setStatus('saved'); } catch (error) { console.error(error); setStatus('error'); } }
    setHistoryOpen(true);
  }
  useEffect(() => {
    if (!pending) return; setStatus('saving');
    timerRef.current = setTimeout(() => { void save(pending); }, 800);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [pending]);
  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const last = pendingRef.current;
    if (last) void window.api.saveDocument(doc.id, last.title, JSON.stringify(last.content));
  }, [doc.id]);

  function handleContent(json: JSONContent) { contentRef.current = json; setPending({ title: titleRef.current, content: json }); }
  function handleTitle(value: string) { setTitle(value); titleRef.current = value; onTitleChange(doc.id, value); setPending({ title: value, content: contentRef.current }); }
  const handleHtmlChange = useCallback((value: string) => setHtml(value), []);
  async function importOffice() {
    setImportError('');
    try {
      const result = await window.api.importOfficeDocument();
      if (!result) return;
      if (result.title) handleTitle(result.title);
      setImportedHtml(null);
      window.setTimeout(() => setImportedHtml(result.html), 0);
      setExportMessage('Documento importado. Revisa el formato y guarda los cambios.');
    } catch (error) { setImportError(error instanceof Error ? error.message : 'No se pudo importar el archivo.'); }
  }
  async function exportAs(format: 'html' | 'md' | 'txt' | 'docx' | 'odt' | 'pdf') {
    setExportMessage('');
    try {
      const ok = await window.api.exportDocumentFile({ title, format, html, css: buildScopedCss(design.customCss) });
      if (ok) setExportMessage(`Documento exportado como .${format}.`);
    } catch (error) { setExportMessage(error instanceof Error ? error.message : 'No se pudo exportar el documento.'); }
    setExportOpen(false);
  }
  const documentStyle: CSSProperties = {
    fontFamily: design.fontFamily, fontSize: design.fontSize, lineHeight: design.lineHeight,
    color: design.color || undefined, background: design.background || undefined,
    maxWidth: design.maxWidth, margin: '0 auto', minHeight: '100%',
  };
  const scopedCss = `.yruama-document{max-width:${design.maxWidth};margin:0 auto;background:${design.background || 'transparent'};color:${design.color || 'inherit'};}.yruama-document .doc-content{font-family:${design.fontFamily};font-size:${design.fontSize};line-height:${design.lineHeight};color:${design.color || 'inherit'};}\n${buildScopedCss(design.customCss)}`;

  return <div className="doc-page">
    <header className="doc-header">
      <input className="doc-title" value={title} placeholder="Sin título" maxLength={200} onChange={(e) => handleTitle(e.target.value)} />
      <span className={`save-status ${status}`}>{status === 'saving' ? 'Guardando…' : status === 'saved' ? 'Guardado' : status === 'error' ? 'Error al guardar' : ''}</span>
      <button className="btn-save" type="button" disabled={!pending} onClick={() => pending && void save(pending)}>Guardar</button>
      <button className="btn-save" type="button" onClick={() => void saveVersion()}>Guardar versión</button>
      <button className="btn-save" type="button" onClick={() => void importOffice()}>Importar .odt/.docx</button>
      <div className="export-wrap">
        <button className="btn-save" type="button" onClick={() => setExportOpen((value) => !value)}>Guardar como ▾</button>
        {exportOpen && <div className="export-menu">
          <button onClick={() => void exportAs('odt')}>OpenDocument (.odt)</button>
          <button onClick={() => void exportAs('docx')}>Word (.docx)</button>
          <button onClick={() => void exportAs('pdf')}>PDF (.pdf)</button>
          <button onClick={() => void exportAs('md')}>Markdown (.md)</button>
          <button onClick={() => void exportAs('html')}>HTML (.html)</button>
          <button onClick={() => void exportAs('txt')}>Texto (.txt)</button>
        </div>}
      </div>
      <button className="btn-save" type="button" onClick={() => setDesignOpen(true)}>HTML / CSS</button>
      <button className="btn-save" type="button" onClick={() => setHistoryOpen((value) => !value)}>Historial</button>
    </header>
    {(importError || exportMessage) && <div className={importError ? 'file-message error' : 'file-message'}>{importError || exportMessage}</div>}
    <Editor initialContent={doc.content} onChange={handleContent} onHtmlChange={handleHtmlChange} importedHtml={importedHtml} documentStyle={documentStyle} customCss={scopedCss} />
    {designOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setDesignOpen(false); }}>
      <section className="design-modal" role="dialog" aria-modal="true" aria-labelledby="design-title">
        <header><div><h2 id="design-title">Diseño del documento</h2><p>Estos ajustes afectan la presentación y la exportación, no el contenido original.</p></div><button type="button" onClick={() => setDesignOpen(false)}>✕</button></header>
        <div className="design-grid">
          <label>Fuente<select value={design.fontFamily} onChange={(e) => setDesign({ ...design, fontFamily: e.target.value })}><option value="Georgia, serif">Georgia</option><option value="Arial, sans-serif">Arial</option><option value="'Times New Roman', serif">Times New Roman</option><option value="'Liberation Serif', serif">Liberation Serif</option><option value="Verdana, sans-serif">Verdana</option><option value="system-ui, sans-serif">Sistema</option></select></label>
          <label>Tamaño<select value={design.fontSize} onChange={(e) => setDesign({ ...design, fontSize: e.target.value })}>{['12px','14px','16px','18px','20px','22px','24px'].map(v => <option key={v}>{v}</option>)}</select></label>
          <label>Color de texto<input type="color" value={design.color || '#e6e3ea'} onChange={(e) => setDesign({ ...design, color: e.target.value })} /></label>
          <label>Fondo del documento<input type="color" value={design.background || '#17171a'} onChange={(e) => setDesign({ ...design, background: e.target.value })} /></label>
          <label>Interlineado<select value={design.lineHeight} onChange={(e) => setDesign({ ...design, lineHeight: e.target.value })}>{['1','1.15','1.3','1.5','1.7','2','2.5'].map(v => <option key={v}>{v}</option>)}</select></label>
          <label>Ancho de texto<select value={design.maxWidth} onChange={(e) => setDesign({ ...design, maxWidth: e.target.value })}><option value="680px">Estrecho</option><option value="760px">Medio</option><option value="820px">Amplio</option><option value="100%">Completo</option></select></label>
        </div>
        <label className="css-label">CSS personalizado <small>Los selectores se limitan al contenido del documento. Ejemplo: p {`{`} margin-bottom: 18px; {`}`}</small><textarea spellCheck={false} value={design.customCss} onChange={(e) => setDesign({ ...design, customCss: e.target.value })} placeholder=".doc-content p { margin-bottom: 1.2em; }" /></label>
        <details className="html-code-details"><summary>Ver HTML generado</summary><div className="html-code-actions"><button type="button" className="secondary-btn" onClick={() => void navigator.clipboard.writeText(html)}>Copiar HTML</button></div><textarea readOnly spellCheck={false} value={html} /></details>
        <details className="html-preview-details"><summary>Vista previa HTML</summary><iframe title="Vista previa del documento HTML" sandbox="" srcDoc={`<!doctype html><html lang="es"><head><meta charset="utf-8"><style>body{font-family:${design.fontFamily};font-size:${design.fontSize};line-height:${design.lineHeight};color:${design.color || '#222'};background:${design.background || '#fff'};padding:20px}${scopedCss}</style></head><body><main class="yruama-document">${html}</main></body></html>`} /></details>
        <div className="design-actions"><button type="button" className="secondary-btn" onClick={() => setDesign(DEFAULT_DESIGN)}>Restablecer</button><button type="button" className="primary-btn" onClick={() => setDesignOpen(false)}>Aplicar diseño</button></div>
      </section>
    </div>}
    {historyOpen && <HistoryPanel documentId={doc.id} currentContent={JSON.stringify(contentRef.current)} onRestore={onRestore} onBeforeRestore={async () => { const last = pendingRef.current; if (last) await save(last); }} />}
  </div>;
}
