import type { RoomMessage, RoomTransport } from './types';

/** Une varios clientes dentro de la misma página. Sirve para pruebas y prototipos. */
export function createMemoryHub() {
  const rooms = new Map<string, Set<(message: RoomMessage) => void>>();

  return {
    connect(code: string): RoomTransport {
      const peers = rooms.get(code) ?? new Set();
      rooms.set(code, peers);
      const own = new Set<(message: RoomMessage) => void>();
      const receive = (message: RoomMessage) => own.forEach((listener) => listener(message));
      peers.add(receive);
      return {
        send(message) {
          for (const peer of peers) if (peer !== receive) peer(structuredClone(message));
        },
        onMessage(listener) {
          own.add(listener);
          return () => void own.delete(listener);
        },
        close() {
          peers.delete(receive);
          own.clear();
        },
      };
    },
  };
}
