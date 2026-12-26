import type { Identity, PartyError, PartyEvent, PartyRoom, RoomAction } from './protocol';

export interface PartyState {
  /** `waking`: el servidor gratuito se duerme y tarda en arrancar. `lost`: se ha cortado y se está reconectando. */
  status: 'connecting' | 'waking' | 'online' | 'lost' | 'closed';
  error: PartyError | 'offline' | null;
  room: PartyRoom | null;
  /** Quién soy. En un solo dispositivo, a quién le toca. */
  self: string;
  /** Todos juegan en este dispositivo. */
  local: boolean;
  /** Reloj de la ronda, en tiempo de `performance.now()`. Infinito mientras se pasa el dispositivo. */
  goAt: number;
  endsAt: number | null;
  /** Jugadas del duelo en curso, en orden. */
  moves: readonly unknown[];
}

export type LiveEvent = Extract<PartyEvent, { t: 'react' | 'prank' }>;

/** Una sala, esté en el servidor o en este dispositivo. La pantalla no nota la diferencia. */
export interface PartyLink {
  getState(): PartyState;
  subscribe(listener: () => void): () => void;
  act(action: RoomAction): void;
  onLive(listener: (event: LiveEvent) => void): () => void;
  /** Ya tengo el dispositivo en la mano: empieza mi turno. */
  ready(): void;
  leave(): void;
}

export interface LocalPartyLink extends PartyLink {
  add(who: Identity): void;
  remove(id: string): void;
}

/** Estado observable con lo que comparten las dos clases de sala. */
export function createLinkCore(initial: PartyState) {
  let state = initial;
  const listeners = new Set<() => void>();
  const live = new Set<(event: LiveEvent) => void>();
  const listen = <T,>(set: Set<T>) => (listener: T) => {
    set.add(listener);
    return () => void set.delete(listener);
  };
  return {
    getState: () => state,
    set(patch: Partial<PartyState>) {
      state = { ...state, ...patch };
      listeners.forEach((listener) => listener());
    },
    emit: (event: LiveEvent) => live.forEach((listener) => listener(event)),
    subscribe: listen(listeners),
    onLive: listen(live),
  };
}

/** Ronda nueva: el reloj y las jugadas empiezan de cero. */
export function roundPatch(previous: PartyRoom | null, room: PartyRoom): Partial<PartyState> {
  if (room.phase !== 'playing') return { room };
  if (previous?.phase === 'playing' && previous.round === room.round && previous.seed === room.seed) return { room };
  const now = performance.now();
  return { room, goAt: now + room.goIn, endsAt: room.endsIn === null ? null : now + room.endsIn, moves: [] };
}
