import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useEditorState } from '@tiptap/react';
import type { Editor } from '@tiptap/react';
import { getFindState } from './findReplace';

interface Props {
  editor: Editor;
  replace: boolean;
  seed: string;
  nonce: number; // cambia cada vez que se pide abrir/enfocar la barra
  onClose: () => void;
}

export function FindBar({ editor, replace, seed, nonce, onClose }: Props) {
  const [term, setTerm] = useState(seed);
  const [replacement, setReplacement] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [showReplace, setShowReplace] = useState(replace);
  const inputRef = useRef<HTMLInputElement>(null);

  const { count, current } = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const s = getFindState(e);
      return { count: s?.matches.length ?? 0, current: s?.current ?? 0 };
    },
  });

  useEffect(() => {
    if (seed) {
      setTerm(seed);
      editor.commands.setSearch(seed, caseSensitive);
    }
    if (replace) setShowReplace(true);
    inputRef.current?.focus();
    inputRef.current?.select();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce]);

  function changeTerm(value: string) {
    setTerm(value);
    editor.commands.setSearch(value, caseSensitive);
  }

  function toggleCase() {
    const next = !caseSensitive;
    setCaseSensitive(next);
    editor.commands.setSearch(term, next);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) editor.commands.findPrev();
      else editor.commands.findNext();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation(); // evita que también salga del modo enfoque
      onClose();
    }
  }

  const status = !term ? '' : count === 0 ? 'Sin resultados' : `${current + 1} de ${count}`;

  return (
    <div className="findbar" onKeyDown={onKeyDown}>
      <div className="find-row">
        <input
          ref={inputRef}
          className="find-input"
          placeholder="Buscar…"
          value={term}
          onChange={(e) => changeTerm(e.target.value)}
        />
        <button type="button" className={`tb-btn${caseSensitive ? ' active' : ''}`} title="Distinguir mayúsculas" onClick={toggleCase}>
          Aa
        </button>
        <span className="find-count">{status}</span>
        <button type="button" className="tb-btn" title="Anterior (Mayús+Enter)" onClick={() => editor.commands.findPrev()}>
          ‹
        </button>
        <button type="button" className="tb-btn" title="Siguiente (Enter)" onClick={() => editor.commands.findNext()}>
          ›
        </button>
        <button type="button" className={`tb-btn${showReplace ? ' active' : ''}`} title="Reemplazar (Ctrl+H)" onClick={() => setShowReplace((v) => !v)}>
          Reemplazar
        </button>
        <button type="button" className="tb-btn" title="Cerrar (Esc)" onClick={onClose}>
          ✕
        </button>
      </div>
      {showReplace && (
        <div className="find-row">
          <input
            className="find-input"
            placeholder="Reemplazar con…"
            value={replacement}
            onChange={(e) => setReplacement(e.target.value)}
          />
          <button type="button" className="tb-btn" disabled={count === 0} onClick={() => editor.commands.replaceCurrent(replacement)}>
            Reemplazar
          </button>
          <button type="button" className="tb-btn" disabled={count === 0} onClick={() => editor.commands.replaceAll(replacement)}>
            Todos
          </button>
        </div>
      )}
    </div>
  );
}
