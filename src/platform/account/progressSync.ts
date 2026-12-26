import type { ScoreRules } from '../registry/types';
import type { PlayerStore } from '../player/playerStore';
import { defaultPlayer, parsePlayer } from '../player/schema';
import type { api as Api } from './api';
import { RequestError } from './api';
import type { ProgressRequest, ProgressResponse } from './contract';
import { mergePlayers } from './merge';

/** Qué cuenta y qué versión hay en este navegador, y si queda algo por subir. */
export interface SyncMark {
  userId: string;
  rev: number;
  dirty: boolean;
}
export interface SyncMarkStorage {
  read(): SyncMark | null;
  write(mark: SyncMark | null): void;
}

interface Options {
  player: PlayerStore;
  marks: SyncMarkStorage;
  request: typeof Api;
  orderOf: (gameId: string) => ScoreRules['order'];
  delay?: number;
}

/** Mantiene el progreso de este navegador al día con la cuenta. */
export function createProgressSync({ player, marks, request, orderOf, delay = 3000 }: Options) {
  let userId: string | null = null;
  let applying = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | null = null;

  const replace = (data: ReturnType<typeof defaultPlayer>) => {
    applying = true;
    player.replace(data);
    applying = false;
  };

  async function pull(id: string): Promise<SyncMark> {
    const remote = await request<ProgressResponse>('GET', '/progress');
    const mark = marks.read();
    const mine = mark === null || mark.userId === id;
    const data = remote.data && parsePlayer(remote.data);
    let dirty = false;
    // Lo que haya dejado otra cuenta en este navegador no se mezcla con esta.
    if (!mine) replace(data ?? defaultPlayer());
    else if (!data) dirty = true;
    else if (mark?.rev === remote.rev) dirty = mark.dirty;
    else if (mark && !mark.dirty) replace(data);
    else {
      replace(mergePlayers(player.getSnapshot(), data, orderOf));
      dirty = true;
    }
    const next = { userId: id, rev: remote.rev, dirty };
    marks.write(next);
    return next;
  }

  async function push(id: string, keepalive: boolean) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const mark = marks.read();
      if (!mark?.dirty || mark.userId !== id) return;
      const data = player.getSnapshot();
      try {
        const { rev } = await request<{ rev: number }>('PUT', '/progress', { rev: mark.rev, data } satisfies ProgressRequest, keepalive);
        marks.write({ userId: id, rev, dirty: player.getSnapshot() !== data });
      } catch (error) {
        if (!(error instanceof RequestError) || error.status !== 409) throw error;
        await pull(id); // otro dispositivo se adelantó: se mezcla y se vuelve a subir
      }
    }
  }

  /** Sube lo pendiente. Lanza si no ha podido. */
  async function flush(keepalive = false): Promise<void> {
    clearTimeout(timer);
    while (running) await running.catch(() => {});
    if (!userId) return;
    running = push(userId, keepalive).finally(() => (running = null));
    return running;
  }

  player.subscribe(() => {
    const mark = marks.read();
    if (applying || !mark) return;
    if (!mark.dirty) marks.write({ ...mark, dirty: true });
    if (!userId) return;
    clearTimeout(timer);
    timer = setTimeout(() => void flush().catch(() => {}), delay);
  });

  return {
    async start(id: string) {
      await pull(id);
      userId = id;
      await flush();
    },
    flush,
    /** Deja de sincronizar. Con `wipe`, borra también el progreso de este navegador. */
    stop({ wipe }: { wipe: boolean }) {
      clearTimeout(timer);
      userId = null;
      marks.write(null);
      if (wipe) replace(defaultPlayer());
    },
    pause() {
      clearTimeout(timer);
      userId = null;
    },
  };
}
