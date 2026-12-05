export interface EditorStats {
  words: number;
  characters: number;
  readingMinutes: number;
}

export function computeStats(text: string): EditorStats {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  return {
    words,
    characters: trimmed.length,
    readingMinutes: words === 0 ? 0 : Math.max(1, Math.round(words / 220)),
  };
}
