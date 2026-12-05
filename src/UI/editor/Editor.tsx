import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, CSSProperties } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import type { Editor as TipTapEditor, JSONContent } from '@tiptap/react';
import { buildExtensions } from './extensions';
import { computeStats } from './stats';
import { FindBar } from './FindBar';
import { Toolbar } from './Toolbar';
import { clampZoom, useZoom } from './useZoom';
import './editor.css';

interface EditorProps {
  initialContent?: JSONContent;
  onChange?: (json: JSONContent) => void;
  onHtmlChange?: (html: string) => void;
  importedHtml?: string | null;
  documentStyle?: CSSProperties;
  customCss?: string;
}

// Editor sin estado propio de documento: recibe el contenido inicial y avisa de los cambios.
// Para otro documento, el padre lo vuelve a montar con otra `key`.
export function Editor({ initialContent, onChange, onHtmlChange, importedHtml, documentStyle, customCss }: EditorProps) {
  const onChangeRef = useRef(onChange);
  const onHtmlChangeRef = useRef(onHtmlChange);
  onChangeRef.current = onChange;
  onHtmlChangeRef.current = onHtmlChange;

  const editor = useEditor({
    extensions: buildExtensions(),
    content: initialContent,
    editorProps: {
      attributes: { class: 'doc-content', spellcheck: 'true', lang: 'es' },
    },
    onUpdate: ({ editor }) => { onChangeRef.current?.(editor.getJSON()); onHtmlChangeRef.current?.(editor.getHTML()); },
  });

  useEffect(() => { if (editor && importedHtml !== undefined && importedHtml !== null) editor.commands.setContent(importedHtml); }, [editor, importedHtml]);
  useEffect(() => { if (editor) onHtmlChangeRef.current?.(editor.getHTML()); }, [editor]);
  if (!editor) return null;
  return <EditorShell editor={editor} documentStyle={documentStyle} customCss={customCss} />;
}

interface FindOpen {
  replace: boolean;
  seed: string;
  nonce: number;
}

function EditorShell({ editor, documentStyle, customCss }: { editor: TipTapEditor; documentStyle?: CSSProperties; customCss?: string }) {
  const { empty, stats } = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      empty: e.isEmpty,
      stats: computeStats(e.getText()),
    }),
  });

  const [zoom, setZoom] = useZoom();
  const [find, setFind] = useState<FindOpen | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Ctrl + rueda = zoom. Se registra a mano porque React marca `wheel` como pasivo.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      setZoom((z) => clampZoom(z + (e.deltaY < 0 ? 10 : -10)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [setZoom]);

  function openFind(replace: boolean) {
    const { from, to, empty: noSelection } = editor.state.selection;
    const text = noSelection ? '' : editor.state.doc.textBetween(from, to, ' ');
    const seed = text.length > 0 && text.length <= 80 ? text : '';
    setFind((prev) => ({
      replace: replace || (prev?.replace ?? false),
      seed: seed || (prev?.seed ?? ''),
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }

  function closeFind() {
    editor.commands.clearSearch();
    setFind(null);
    editor.commands.focus();
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey)) return;
    const k = e.key.toLowerCase();
    if (k === 'f') {
      e.preventDefault();
      openFind(false);
    } else if (k === 'h') {
      e.preventDefault();
      openFind(true);
    }
  }

  return (
    <div className="editor-shell" onKeyDown={onKeyDown}>
      <Toolbar editor={editor} onFind={() => openFind(false)} />
      {find && (
        <FindBar
          editor={editor}
          replace={find.replace}
          seed={find.seed}
          nonce={find.nonce}
          onClose={closeFind}
        />
      )}
      {customCss && <style>{customCss}</style>}
      <div className="editor-scroll" ref={scrollRef}>
        <div className="paper" style={{ zoom: zoom / 100 }}>
          <div className="yruama-document" style={documentStyle}>
          {empty && <div className="paper-placeholder">Empieza a escribir…</div>}
          <EditorContent editor={editor} />
          </div>
        </div>
      </div>
      <div className="editor-status">
        <span>{stats.words} palabras</span>
        <span>{stats.characters} caracteres</span>
        <span>{stats.readingMinutes} min de lectura</span>
        <span className="spacer" />
        <button type="button" className="zoom-btn" title="Alejar" onClick={() => setZoom((z) => clampZoom(z - 10))}>
          −
        </button>
        <button type="button" className="zoom-pct" title="Restablecer zoom" onClick={() => setZoom(100)}>
          {zoom}%
        </button>
        <button type="button" className="zoom-btn" title="Acercar" onClick={() => setZoom((z) => clampZoom(z + 10))}>
          +
        </button>
      </div>
    </div>
  );
}
