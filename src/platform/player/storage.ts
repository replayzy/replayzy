import type { PlayerData } from './types';
import { parsePlayer } from './schema';

/**
 * Dónde viven los datos del jugador. Hoy es el navegador; para pasar a una base
 * de datos basta con otra implementación que además sincronice con la API.
 */
export interface PlayerStorage {
  load(): PlayerData | null;
  /** Devuelve `false` si no se ha podido guardar. */
  save(data: PlayerData): boolean;
  /** Avisa cuando los datos cambian fuera de esta pestaña. */
  watch?(onChange: (data: PlayerData | null) => void): () => void;
}

const KEY = 'replayzy:player';

export const browserStorage: PlayerStorage = {
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? parsePlayer(JSON.parse(raw)) : null;
    } catch {
      return null; // almacenamiento bloqueado o JSON corrupto: se empieza de cero
    }
  },
  save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  },
  watch(onChange) {
    const listener = (event: StorageEvent) => {
      if (event.key === KEY || event.key === null) onChange(browserStorage.load());
    };
    window.addEventListener('storage', listener);
    return () => window.removeEventListener('storage', listener);
  },
};
