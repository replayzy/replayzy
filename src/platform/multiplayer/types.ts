export interface RoomPlayer {
  id: string;
  name: string;
  avatar: string;
  ready: boolean;
}

/** Mensajes entre jugadores de una sala. `seq` crece por emisor y permite descartar los atrasados. */
export type RoomMessage =
  | { type: 'hello'; player: RoomPlayer }
  | { type: 'presence'; player: RoomPlayer }
  | { type: 'leave'; playerId: string }
  | { type: 'start'; from: string; seed: number }
  | { type: 'state'; from: string; seq: number; payload: unknown };

/**
 * Canal de una sala. Hoy existe `createMemoryHub` (pruebas y juego local);
 * mañana, una implementación con WebSocket. El resto del código no cambia.
 */
export interface RoomTransport {
  send(message: RoomMessage): void;
  onMessage(listener: (message: RoomMessage) => void): () => void;
  close(): void;
}

export interface RoomState {
  code: string;
  phase: 'lobby' | 'playing';
  /** Semilla común: con ella todos generan exactamente la misma partida. */
  seed: number | null;
  self: string;
  players: RoomPlayer[];
}
