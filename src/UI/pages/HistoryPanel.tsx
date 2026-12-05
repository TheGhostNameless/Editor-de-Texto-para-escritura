import { useEffect, useMemo, useState } from 'react';
import type { DocumentVersionInfo } from '../../core/api';

interface Props {
  documentId: string;
  currentContent: string;
  onRestore: () => void;
  onBeforeRestore: () => Promise<void>;
}

function extractText(raw: string): string {
  try {
    const walk = (node: any): string => {
      if (!node || typeof node !== 'object') return '';
      if (node.type === 'text') return String(node.text ?? '');
      if (node.type === 'hardBreak') return '\n';
      const children = Array.isArray(node.content) ? node.content.map(walk).join('') : '';
      return ['paragraph', 'heading', 'blockquote', 'listItem'].includes(node.type) ? `${children}\n` : children;
    };
    return walk(JSON.parse(raw)).trim();
  } catch { return ''; }
}

function downloadFile(filename: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = filename; anchor.click();
  URL.revokeObjectURL(url);
}

export function HistoryPanel({ documentId, currentContent, onRestore, onBeforeRestore }: Props) {
  const [versions, setVersions] = useState<DocumentVersionInfo[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedContent, setSelectedContent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function refresh() {
    const rows = await window.api.listDocumentVersions(documentId);
    setVersions(rows);
    if (selectedId && !rows.some((row) => row.id === selectedId)) setSelectedId(null);
  }
  useEffect(() => { void refresh(); }, [documentId]);

  useEffect(() => {
    if (!selectedId) { setSelectedContent(null); return; }
    window.api.getDocumentVersion(selectedId).then((version) => setSelectedContent(version?.content ?? null));
  }, [selectedId]);

  const comparison = useMemo(() => {
    if (selectedContent === null) return [];
    const oldLines = extractText(selectedContent).split('\n');
    const newLines = extractText(currentContent).split('\n');
    const max = Math.max(oldLines.length, newLines.length);
    return Array.from({ length: max }, (_, index) => ({ old: oldLines[index] ?? '', current: newLines[index] ?? '' }))
      .filter((line) => line.old !== line.current);
  }, [selectedContent, currentContent]);

  async function restore() {
    if (!selectedId || !window.confirm('¿Restaurar esta versión? El contenido actual se conservará como una versión anterior.')) return;
    setBusy(true); setMessage('');
    try {
      await onBeforeRestore();
      await window.api.restoreDocumentVersion(selectedId);
      setMessage('Versión restaurada.');
      await refresh(); onRestore();
    } catch (error) { setMessage(`No se pudo restaurar: ${String(error)}`); }
    finally { setBusy(false); }
  }

  return <section className="history-panel">
    <div className="history-head"><div><h3>Historial</h3><p>Versiones guardadas manualmente.</p></div>
      <button type="button" onClick={() => void refresh()}>Actualizar</button></div>
    {!versions.length ? <p className="muted">Todavía no hay versiones. Usa «Guardar versión» para crear la primera.</p> :
      <div className="version-list">{versions.map((version) => <button type="button" key={version.id}
        className={`version-item${selectedId === version.id ? ' active' : ''}`} onClick={() => setSelectedId(version.id)}>
        <strong>{version.label || 'Versión'}</strong><span>{new Date(version.createdAt).toLocaleString()}</span>
      </button>)}</div>}
    {selectedId && <div className="history-detail">
      <h4>Comparación con el documento actual</h4>
      {selectedContent === null ? <p className="muted">Cargando versión…</p> : comparison.length === 0 ?
        <p className="muted">No hay diferencias de texto visibles.</p> :
        <div className="diff-list">{comparison.map((line, index) => <div className="diff-row" key={index}>
          {line.old && <div className="diff-old">− {line.old}</div>}{line.current && <div className="diff-new">+ {line.current}</div>}
        </div>)}</div>}
      <button type="button" className="btn-restore" disabled={busy || selectedContent === null} onClick={() => void restore()}>Restaurar esta versión</button>
    </div>}
    {message && <p className="history-message">{message}</p>}
  </section>;
}

export function exportDocument(title: string, content: string, format: 'txt' | 'md' | 'json') {
  const safeTitle = (title.trim() || 'Documento').replace(/[\\/:*?"<>|]/g, '-');
  if (format === 'json') downloadFile(`${safeTitle}.json`, content, 'application/json;charset=utf-8');
  else {
    const text = extractText(content);
    downloadFile(`${safeTitle}.${format}`, text, 'text/plain;charset=utf-8');
  }
}
