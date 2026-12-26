import type { Presence } from '@/platform/social/types';

const ONLINE_MS = 150_000;
const SEEN_EVERY_MS = 10 * 60_000;

/**
 * Quién está conectado. Vive en memoria a propósito: caduca en minutos y así
 * no gasta órdenes de Redis. Con más de un servidor habría que moverlo allí.
 */
export function createPresence(markSeen: (id: string) => Promise<void>, now: () => number = Date.now) {
  const online = new Map<string, { at: number; gameId: string | null; saved: number }>();
  return {
    async beat(id: string, gameId: string | null) {
      const at = now();
      for (const [key, entry] of online) if (at - entry.at > SEEN_EVERY_MS) online.delete(key);
      const saved = online.get(id)?.saved ?? 0;
      const due = at - saved > SEEN_EVERY_MS;
      online.set(id, { at, gameId, saved: due ? at : saved });
      if (due) await markSeen(id);
    },
    leave: (id: string) => void online.delete(id),
    get(id: string, lastSeen: number | null): Presence {
      const entry = online.get(id);
      if (!entry || now() - entry.at > ONLINE_MS) return { status: 'offline', lastSeen: entry?.at ?? lastSeen };
      return entry.gameId ? { status: 'playing', gameId: entry.gameId } : { status: 'online' };
    },
  };
}

export type PresenceTracker = ReturnType<typeof createPresence>;
