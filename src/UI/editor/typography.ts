import { Extension } from '@tiptap/core';
import type { CommandProps } from '@tiptap/core';
import '@tiptap/extension-text-style';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    documentTypography: {
      setFontFamily: (value: string) => ReturnType;
      unsetFontFamily: () => ReturnType;
      setFontSize: (value: string) => ReturnType;
      unsetFontSize: () => ReturnType;
      setTextColor: (value: string) => ReturnType;
      unsetTextColor: () => ReturnType;
      setLineHeight: (value: string) => ReturnType;
      unsetLineHeight: () => ReturnType;
    };
  }
}

const BLOCK_TYPES = ['paragraph', 'heading'];

// Fuente, tamaño y color van en la marca `textStyle`; el interlineado, en cada párrafo/título.
export const Typography = Extension.create({
  name: 'documentTypography',

  addGlobalAttributes() {
    return [
      {
        types: ['textStyle'],
        attributes: {
          fontFamily: {
            default: null,
            parseHTML: (el: HTMLElement) => el.style.fontFamily || null,
            renderHTML: (attrs: Record<string, unknown>) =>
              attrs.fontFamily ? { style: `font-family: ${String(attrs.fontFamily)}` } : {},
          },
          fontSize: {
            default: null,
            parseHTML: (el: HTMLElement) => el.style.fontSize || null,
            renderHTML: (attrs: Record<string, unknown>) =>
              attrs.fontSize ? { style: `font-size: ${String(attrs.fontSize)}` } : {},
          },
          color: {
            default: null,
            parseHTML: (el: HTMLElement) => el.style.color || null,
            renderHTML: (attrs: Record<string, unknown>) =>
              attrs.color ? { style: `color: ${String(attrs.color)}` } : {},
          },
        },
      },
      {
        types: BLOCK_TYPES,
        attributes: {
          lineHeight: {
            default: null,
            parseHTML: (el: HTMLElement) => el.style.lineHeight || null,
            renderHTML: (attrs: Record<string, unknown>) =>
              attrs.lineHeight ? { style: `line-height: ${String(attrs.lineHeight)}` } : {},
          },
        },
      },
    ];
  },

  addCommands() {
    const setStyle = (attr: string, value: string) => ({ chain }: CommandProps) =>
      chain().setMark('textStyle', { [attr]: value }).run();
    const unsetStyle = (attr: string) => ({ chain }: CommandProps) =>
      chain().setMark('textStyle', { [attr]: null }).removeEmptyTextStyle().run();
    const setBlock = (value: string | null) => ({ commands }: CommandProps) =>
      BLOCK_TYPES.map((type) => commands.updateAttributes(type, { lineHeight: value })).every(Boolean);

    return {
      setFontFamily: (value: string) => setStyle('fontFamily', value),
      unsetFontFamily: () => unsetStyle('fontFamily'),
      setFontSize: (value: string) => setStyle('fontSize', value),
      unsetFontSize: () => unsetStyle('fontSize'),
      setTextColor: (value: string) => setStyle('color', value),
      unsetTextColor: () => unsetStyle('color'),
      setLineHeight: (value: string) => setBlock(value),
      unsetLineHeight: () => setBlock(null),
    };
  },
});
