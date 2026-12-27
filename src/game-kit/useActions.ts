import { useCallback, useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { Scene } from './types';

interface ActionOptions {
  keys: Record<string, string> | undefined;
  sceneRef: RefObject<Scene | null>;
  running: boolean;
  /** Hay una partida delante, aunque esté parada: sus teclas no mueven la página. */
  still: boolean;
  onPause: () => void;
}

/** Une teclado y botones táctiles en acciones con nombre ("left", "jump"...). */
export function useActions({ keys, sceneRef, running, still, onPause }: ActionOptions) {
  // Cada acción puede estar pulsada desde varias fuentes a la vez (A y flecha izquierda).
  const held = useRef(new Map<string, Set<string>>());

  const set = useCallback((action: string, source: string, down: boolean) => {
    const sources = held.current.get(action) ?? new Set<string>();
    held.current.set(action, sources);
    const before = sources.size > 0;
    if (down) sources.add(source);
    else sources.delete(source);
    const after = sources.size > 0;
    if (before !== after) sceneRef.current?.onAction?.(action, after);
  }, [sceneRef]);

  const isHeld = useCallback((action: string) => (held.current.get(action)?.size ?? 0) > 0, []);

  useEffect(() => {
    if (!running) return;
    const pressed = held.current;
    const onKey = (event: KeyboardEvent) => {
      const down = event.type === 'keydown';
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select')) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (down && (event.code === 'Escape' || event.code === 'KeyP')) {
        onPause();
        return;
      }
      const action = keys?.[event.code];
      if (!action) return;
      event.preventDefault();
      if (!event.repeat) set(action, event.code, down);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      pressed.clear();
    };
  }, [keys, running, onPause, set]);

  // Quien sigue pulsando espacio al acabar no debe acabar al pie de la página.
  useEffect(() => {
    if (running || !still) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.target === document.body && keys?.[event.code]) event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [keys, running, still]);

  return { set, isHeld };
}
