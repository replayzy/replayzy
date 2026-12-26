import type { RoomMessage, RoomPlayer, RoomState, RoomTransport } from './types';

export interface RoomClient {
  getState(): RoomState;
  subscribe(listener: () => void): () => void;
  setReady(ready: boolean): void;
  /** Empieza la partida para todos con una semilla común. */
  start(seed: number): void;
  sendState(payload: unknown): void;
  onPeerState(listener: (playerId: string, payload: unknown) => void): () => void;
  leave(): void;
}

/** Lógica de sala independiente del transporte: quién está, quién está listo y estado compartido. */
export function joinRoom(code: string, player: Omit<RoomPlayer, 'ready'>, transport: RoomTransport): RoomClient {
  let self: RoomPlayer = { ...player, ready: false };
  let state: RoomState = { code, phase: 'lobby', seed: null, self: self.id, players: [self] };
  let seq = 0;
  const lastSeq = new Map<string, number>();
  const listeners = new Set<() => void>();
  const peerListeners = new Set<(playerId: string, payload: unknown) => void>();

  const set = (patch: Partial<RoomState>) => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  };
  const upsert = (next: RoomPlayer) => {
    const known = state.players.some((item) => item.id === next.id);
    set({ players: known ? state.players.map((item) => (item.id === next.id ? next : item)) : [...state.players, next] });
  };
  const onMessage = (message: RoomMessage) => {
    switch (message.type) {
      case 'hello': // alguien entra: lo añadimos y nos presentamos
        upsert(message.player);
        transport.send({ type: 'presence', player: self });
        break;
      case 'presence':
        upsert(message.player);
        break;
      case 'leave':
        lastSeq.delete(message.playerId);
        set({ players: state.players.filter((item) => item.id !== message.playerId) });
        break;
      case 'start':
        set({ phase: 'playing', seed: message.seed });
        break;
      case 'state':
        if (message.seq <= (lastSeq.get(message.from) ?? 0)) return;
        lastSeq.set(message.from, message.seq);
        peerListeners.forEach((listener) => listener(message.from, message.payload));
        break;
    }
  };

  transport.onMessage(onMessage);
  transport.send({ type: 'hello', player: self });

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    setReady(ready) {
      self = { ...self, ready };
      upsert(self);
      transport.send({ type: 'presence', player: self });
    },
    start(seed) {
      set({ phase: 'playing', seed });
      transport.send({ type: 'start', from: self.id, seed });
    },
    sendState(payload) {
      transport.send({ type: 'state', from: self.id, seq: ++seq, payload });
    },
    onPeerState(listener) {
      peerListeners.add(listener);
      return () => void peerListeners.delete(listener);
    },
    leave() {
      transport.send({ type: 'leave', playerId: self.id });
      transport.close();
      listeners.clear();
      peerListeners.clear();
    },
  };
}
