import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useEditorState } from '@tiptap/react';
import type { Editor } from '@tiptap/react';
import { useView } from '../context/ViewContext';
import { COLORS, FONT_FAMILIES, FONT_SIZES, LINE_HEIGHTS } from './options';

type BlockType = 'p' | 'h1' | 'h2' | 'h3';
type Align = 'left' | 'center' | 'right' | 'justify';

interface BtnProps {
  label: ReactNode;
  title: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

// onMouseDown evita que el botón le quite el foco (y la selección) al editor.
function Btn({ label, title, active, disabled, onClick }: BtnProps) {
  return (
    <button
      type="button"
      className={`tb-btn${active ? ' active' : ''}`}
      title={title}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

function AlignIcon({ kind }: { kind: Align }) {
  const widths = kind === 'justify' ? [14, 14, 14, 14] : [14, 9, 14, 9];
  const xFor = (w: number) => (kind === 'center' ? (16 - w) / 2 : kind === 'right' ? 15 - w : 1);
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      {widths.map((w, i) => (
        <rect key={i} x={xFor(w)} y={2 + i * 3.6} width={w} height={1.6} rx={0.8} fill="currentColor" />
      ))}
    </svg>
  );
}

function ColorButton({ editor, current }: { editor: Editor; current: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div className="tb-color" ref={ref}>
      <Btn
        label={
          <span className="color-a" style={{ borderBottomColor: current || 'var(--paper-fg)' }}>
            A
          </span>
        }
        title="Color de texto"
        active={open}
        onClick={() => setOpen((o) => !o)}
      />
      {open && (
        <div className="color-pop">
          <div className="swatches">
            {COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                className="swatch"
                title={c.name}
                style={{ background: c.value }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  editor.chain().focus().setTextColor(c.value).run();
                  setOpen(false);
                }}
              />
            ))}
          </div>
          <button
            type="button"
            className="swatch-reset"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              editor.chain().focus().unsetTextColor().run();
              setOpen(false);
            }}
          >
            Quitar color
          </button>
        </div>
      )}
    </div>
  );
}

export function Toolbar({ editor, onFind }: { editor: Editor; onFind: () => void }) {
  const { toggleFocus } = useView();

  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const block: BlockType = e.isActive('heading', { level: 1 })
        ? 'h1'
        : e.isActive('heading', { level: 2 })
          ? 'h2'
          : e.isActive('heading', { level: 3 })
            ? 'h3'
            : 'p';
      const align: Align = e.isActive({ textAlign: 'center' })
        ? 'center'
        : e.isActive({ textAlign: 'right' })
          ? 'right'
          : e.isActive({ textAlign: 'justify' })
            ? 'justify'
            : 'left';
      const ts = e.getAttributes('textStyle');
      const lineHeight = e.getAttributes('paragraph').lineHeight ?? e.getAttributes('heading').lineHeight;
      return {
        block,
        align,
        bold: e.isActive('bold'),
        italic: e.isActive('italic'),
        underline: e.isActive('underline'),
        strike: e.isActive('strike'),
        bullet: e.isActive('bulletList'),
        ordered: e.isActive('orderedList'),
        quote: e.isActive('blockquote'),
        fontFamily: (ts.fontFamily as string | null) ?? '',
        fontSize: (ts.fontSize as string | null) ?? '',
        color: (ts.color as string | null) ?? '',
        lineHeight: (lineHeight as string | null | undefined) ?? '',
        canUndo: e.can().undo(),
        canRedo: e.can().redo(),
      };
    },
  });

  const chain = () => editor.chain().focus();

  function changeBlock(value: BlockType) {
    if (value === 'p') chain().setParagraph().run();
    else chain().setHeading({ level: Number(value.slice(1)) as 1 | 2 | 3 }).run();
  }

  const knownFamily = FONT_FAMILIES.some((f) => f.value === s.fontFamily);
  const knownSize = FONT_SIZES.includes(s.fontSize);
  const knownLine = LINE_HEIGHTS.some((l) => l.value === s.lineHeight);

  return (
    <div className="toolbar" role="toolbar" aria-label="Formato">
      <Btn label="↶" title="Deshacer (Ctrl+Z)" disabled={!s.canUndo} onClick={() => chain().undo().run()} />
      <Btn label="↷" title="Rehacer (Ctrl+Y)" disabled={!s.canRedo} onClick={() => chain().redo().run()} />
      <span className="tb-sep" />

      <select className="tb-select" value={s.block} onChange={(e) => changeBlock(e.target.value as BlockType)} title="Estilo de párrafo">
        <option value="p">Párrafo</option>
        <option value="h1">Título 1</option>
        <option value="h2">Título 2</option>
        <option value="h3">Título 3</option>
      </select>

      <select
        className="tb-select tb-font"
        value={knownFamily ? s.fontFamily : ''}
        title="Fuente"
        onChange={(e) => {
          const v = e.target.value;
          if (v) chain().setFontFamily(v).run();
          else chain().unsetFontFamily().run();
        }}
      >
        <option value="">Fuente</option>
        {FONT_FAMILIES.map((f) => (
          <option key={f.label} value={f.value}>
            {f.label}
          </option>
        ))}
      </select>

      <select
        className="tb-select tb-size"
        value={knownSize ? s.fontSize : ''}
        title="Tamaño"
        onChange={(e) => {
          const v = e.target.value;
          if (v) chain().setFontSize(v).run();
          else chain().unsetFontSize().run();
        }}
      >
        <option value="">Tamaño</option>
        {FONT_SIZES.map((size) => (
          <option key={size} value={size}>
            {size.replace('pt', ' pt')}
          </option>
        ))}
      </select>
      <span className="tb-sep" />

      <Btn label={<b>N</b>} title="Negrita (Ctrl+B)" active={s.bold} onClick={() => chain().toggleBold().run()} />
      <Btn label={<i>K</i>} title="Cursiva (Ctrl+I)" active={s.italic} onClick={() => chain().toggleItalic().run()} />
      <Btn label={<u>S</u>} title="Subrayado (Ctrl+U)" active={s.underline} onClick={() => chain().toggleUnderline().run()} />
      <Btn label={<s>abc</s>} title="Tachado" active={s.strike} onClick={() => chain().toggleStrike().run()} />
      <ColorButton editor={editor} current={s.color} />

      <span className="tb-break" />

      <Btn label={<AlignIcon kind="left" />} title="Alinear a la izquierda" active={s.align === 'left'} onClick={() => chain().setTextAlign('left').run()} />
      <Btn label={<AlignIcon kind="center" />} title="Centrar" active={s.align === 'center'} onClick={() => chain().setTextAlign('center').run()} />
      <Btn label={<AlignIcon kind="right" />} title="Alinear a la derecha" active={s.align === 'right'} onClick={() => chain().setTextAlign('right').run()} />
      <Btn label={<AlignIcon kind="justify" />} title="Justificar" active={s.align === 'justify'} onClick={() => chain().setTextAlign('justify').run()} />

      <select
        className="tb-select tb-line"
        value={knownLine ? s.lineHeight : ''}
        title="Interlineado"
        onChange={(e) => {
          const v = e.target.value;
          if (v) chain().setLineHeight(v).run();
          else chain().unsetLineHeight().run();
        }}
      >
        <option value="">Interlineado</option>
        {LINE_HEIGHTS.map((l) => (
          <option key={l.value} value={l.value}>
            {l.label}
          </option>
        ))}
      </select>
      <span className="tb-sep" />

      <Btn label="• Lista" title="Lista con viñetas" active={s.bullet} onClick={() => chain().toggleBulletList().run()} />
      <Btn label="1. Lista" title="Lista numerada" active={s.ordered} onClick={() => chain().toggleOrderedList().run()} />
      <Btn label="❝" title="Cita" active={s.quote} onClick={() => chain().toggleBlockquote().run()} />
      <Btn label="―" title="Línea horizontal" onClick={() => chain().setHorizontalRule().run()} />
      <Btn label="Tx" title="Quitar formato" onClick={() => chain().unsetAllMarks().clearNodes().run()} />
      <span className="tb-sep" />

      <Btn label="Buscar" title="Buscar y reemplazar (Ctrl+F)" onClick={onFind} />
      <Btn label="Enfoque" title="Modo enfoque (Esc para salir)" onClick={toggleFocus} />
    </div>
  );
}
