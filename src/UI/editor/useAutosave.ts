import { useEffect, useRef, useState } from 'react';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

// Guarda `value` tras `delay` ms sin cambios. Si el componente se desmonta con
// cambios pendientes (p. ej. al cambiar de documento) los guarda de inmediato.
export function useAutosave<T>(
  value: T | null,
  save: (value: T) => Promise<void>,
  delay = 800,
): SaveStatus {
  const [status, setStatus] = useState<SaveStatus>('idle');
  const saveRef = useRef(save);
  saveRef.current = save;
  const valueRef = useRef<T | null>(value);
  valueRef.current = value;
  const dirty = useRef(false);

  useEffect(() => {
    if (value === null) return;
    dirty.current = true;
    setStatus('saving');
    const timer = setTimeout(async () => {
      try {
        await saveRef.current(value);
        dirty.current = false;
        setStatus('saved');
      } catch {
        setStatus('error');
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  useEffect(
    () => () => {
      if (dirty.current && valueRef.current !== null) {
        void saveRef.current(valueRef.current);
      }
    },
    [],
  );

  return status;
}
