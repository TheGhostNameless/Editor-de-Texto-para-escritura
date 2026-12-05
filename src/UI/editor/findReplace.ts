import { Extension } from '@tiptap/core';
import type { Editor } from '@tiptap/core';
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state';
import type { EditorState, Transaction } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { Node as PMNode } from '@tiptap/pm/model';

export interface FindRange {
  from: number;
  to: number;
}

export interface FindState {
  term: string;
  caseSensitive: boolean;
  matches: FindRange[];
  current: number;
}

type FindMeta = Partial<Pick<FindState, 'term' | 'caseSensitive' | 'current'>>;

const findKey = new PluginKey<FindState>('findReplace');

export function getFindState(editor: Editor): FindState | undefined {
  return findKey.getState(editor.state);
}

// Limitación conocida (v1): solo encuentra coincidencias dentro de un mismo tramo de texto,
// no las que cruzan un cambio de formato (p. ej. mitad en negrita).
function findMatches(doc: PMNode, term: string, caseSensitive: boolean): FindRange[] {
  if (!term) return [];
  const needle = caseSensitive ? term : term.toLowerCase();
  const out: FindRange[] = [];
  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    const hay = caseSensitive ? node.text : node.text.toLowerCase();
    let i = hay.indexOf(needle);
    while (i !== -1) {
      out.push({ from: pos + i, to: pos + i + needle.length });
      i = hay.indexOf(needle, i + needle.length);
    }
  });
  return out;
}

function select(tr: Transaction, range: FindRange): void {
  tr.setSelection(TextSelection.create(tr.doc, range.from, range.to)).scrollIntoView();
}

function jump(state: EditorState, tr: Transaction, delta: 1 | -1): boolean {
  const s = findKey.getState(state);
  if (!s || s.matches.length === 0) return false;
  const next = (s.current + delta + s.matches.length) % s.matches.length;
  tr.setMeta(findKey, { current: next } satisfies FindMeta);
  select(tr, s.matches[next]);
  return true;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    findReplace: {
      setSearch: (term: string, caseSensitive?: boolean) => ReturnType;
      findNext: () => ReturnType;
      findPrev: () => ReturnType;
      replaceCurrent: (replacement: string) => ReturnType;
      replaceAll: (replacement: string) => ReturnType;
      clearSearch: () => ReturnType;
    };
  }
}

export const FindReplace = Extension.create({
  name: 'findReplace',

  addCommands() {
    return {
      setSearch:
        (term: string, caseSensitive?: boolean) =>
        ({ state, tr }) => {
          const cs = caseSensitive ?? findKey.getState(state)?.caseSensitive ?? false;
          const matches = findMatches(tr.doc, term, cs);
          tr.setMeta(findKey, { term, caseSensitive: cs, current: 0 } satisfies FindMeta);
          if (matches.length > 0) select(tr, matches[0]);
          return true;
        },

      findNext: () => ({ state, tr }) => jump(state, tr, 1),
      findPrev: () => ({ state, tr }) => jump(state, tr, -1),

      replaceCurrent:
        (replacement: string) =>
        ({ state, tr }) => {
          const s = findKey.getState(state);
          if (!s || s.matches.length === 0) return false;
          const m = s.matches[s.current];
          tr.insertText(replacement, m.from, m.to);
          const after = findMatches(tr.doc, s.term, s.caseSensitive);
          if (after.length > 0) {
            const idx = Math.min(s.current, after.length - 1);
            tr.setMeta(findKey, { current: idx } satisfies FindMeta);
            select(tr, after[idx]);
          }
          return true;
        },

      replaceAll:
        (replacement: string) =>
        ({ state, tr }) => {
          const s = findKey.getState(state);
          if (!s || s.matches.length === 0) return false;
          // De atrás hacia adelante para que las posiciones anteriores no se desplacen.
          for (let i = s.matches.length - 1; i >= 0; i--) {
            tr.insertText(replacement, s.matches[i].from, s.matches[i].to);
          }
          return true;
        },

      clearSearch:
        () =>
        ({ tr }) => {
          tr.setMeta(findKey, { term: '', current: 0 } satisfies FindMeta);
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin<FindState>({
        key: findKey,
        state: {
          init: (): FindState => ({ term: '', caseSensitive: false, matches: [], current: 0 }),
          apply(tr, prev): FindState {
            const meta = tr.getMeta(findKey) as FindMeta | undefined;
            if (!meta && !tr.docChanged) return prev;
            const term = meta?.term ?? prev.term;
            const caseSensitive = meta?.caseSensitive ?? prev.caseSensitive;
            const matches = findMatches(tr.doc, term, caseSensitive);
            const wanted = meta?.current ?? prev.current;
            const current = matches.length === 0 ? 0 : Math.min(wanted, matches.length - 1);
            return { term, caseSensitive, matches, current };
          },
        },
        props: {
          decorations(state) {
            const s = findKey.getState(state);
            if (!s || s.matches.length === 0) return DecorationSet.empty;
            return DecorationSet.create(
              state.doc,
              s.matches.map((m, i) =>
                Decoration.inline(m.from, m.to, {
                  class: i === s.current ? 'find-match find-current' : 'find-match',
                }),
              ),
            );
          },
        },
      }),
    ];
  },
});
