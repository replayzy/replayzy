import { useSyncExternalStore } from 'react';
import { Download } from 'lucide-react';
import type { GameEntry } from '@/platform/registry/types';

interface InstallEvent extends Event {
  prompt(): Promise<void>;
}

/** El navegador avisa una sola vez, a veces antes de que la página exista. */
let pending: InstallEvent | null = null;
const listeners = new Set<() => void>();
const set = (event: InstallEvent | null) => {
  pending = event;
  listeners.forEach((listener) => listener());
};
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    set(event as InstallEvent);
  });
  window.addEventListener('appinstalled', () => set(null));
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** Instala este juego como una aplicación suelta, con su icono y su nombre. */
export function InstallButton({ game }: { game: GameEntry }) {
  const event = useSyncExternalStore(subscribe, () => pending, () => null);
  if (!event) return null;
  return (
    <button type="button" className="button" aria-label={`Instalar ${game.title}`} onClick={() => { void event.prompt(); set(null); }}>
      <Download aria-hidden size={18} /> Instalar
    </button>
  );
}
