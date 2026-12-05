import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import { Typography } from './typography';
import { FindReplace } from './findReplace';

// Punto único para registrar extensiones del editor.
// Futuras partes agregan aquí: menciones (@), nodos de requisito (SRS), tablas, etc.
export function buildExtensions() {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      // En Electron un clic en un enlace navegaría la ventana: lo desactivamos.
      link: { openOnClick: false },
    }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    TextStyle,
    Typography,
    FindReplace,
  ];
}
