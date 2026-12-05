import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

interface ViewState {
  focusMode: boolean;
  toggleFocus: () => void;
  exitFocus: () => void;
}

const ViewContext = createContext<ViewState | null>(null);

export function ViewProvider({ children }: { children: ReactNode }) {
  const [focusMode, setFocusMode] = useState(false);
  const toggleFocus = useCallback(() => setFocusMode((v) => !v), []);
  const exitFocus = useCallback(() => setFocusMode(false), []);

  // Esc sale del modo enfoque.
  useEffect(() => {
    if (!focusMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocusMode(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusMode]);

  const value = useMemo(() => ({ focusMode, toggleFocus, exitFocus }), [focusMode, toggleFocus, exitFocus]);
  return <ViewContext.Provider value={value}>{children}</ViewContext.Provider>;
}

export function useView(): ViewState {
  const ctx = useContext(ViewContext);
  if (!ctx) throw new Error('useView debe usarse dentro de <ViewProvider>');
  return ctx;
}
