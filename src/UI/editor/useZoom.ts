import { useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { MAX_ZOOM, MIN_ZOOM } from './options';

const KEY = 'editor.zoom';

export function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value)));
}

function load(): number {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? clampZoom(Number(raw)) : 100;
  } catch {
    return 100;
  }
}

// Zoom en porcentaje (50–200), recordado entre sesiones.
export function useZoom(): [number, Dispatch<SetStateAction<number>>] {
  const [zoom, setZoom] = useState<number>(load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, String(zoom));
    } catch {
      /* sin almacenamiento disponible: se ignora */
    }
  }, [zoom]);
  return [zoom, setZoom];
}
