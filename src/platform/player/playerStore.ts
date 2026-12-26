import type { ScoreRules } from '../registry/types';
import { isBetter, MAIN_BOARD } from '../registry/score';
import type { PlayerData, PlayerProfile, PlayerSettings } from './types';
import { cleanName, defaultPlayer } from './schema';
import type { PlayerStorage } from './storage';

const MAX_RECENTS = 12;
const MAX_HISTORY = 60;

export interface RecordResult {
  isRecord: boolean;
  best: number;
  previousBest: number | null;
}

/** Estado del jugador + acciones. No sabe nada de React ni de dónde se guarda. */
export function createPlayerStore(storage: PlayerStorage, now: () => number = Date.now) {
  let data = storage.load() ?? defaultPlayer();
  let persisted = true;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());

  const update = (patch: Partial<PlayerData>) => {
    data = { ...data, ...patch };
    persisted = storage.save(data);
    notify();
  };

  storage.watch?.((next) => {
    data = next ?? defaultPlayer();
    notify();
  });

  return {
    getSnapshot: () => data,
    /** `false` si el navegador no deja guardar (modo privado estricto, sin espacio...). */
    isPersisted: () => persisted,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },

    toggleFavorite(gameId: string) {
      const favorites = data.favorites.includes(gameId)
        ? data.favorites.filter((id) => id !== gameId)
        : [gameId, ...data.favorites];
      update({ favorites });
    },

    registerPlay(gameId: string) {
      update({
        recents: [{ gameId, at: now() }, ...data.recents.filter((item) => item.gameId !== gameId)].slice(0, MAX_RECENTS),
        plays: { ...data.plays, [gameId]: (data.plays[gameId] ?? 0) + 1 },
      });
    },

    submitScore(gameId: string, order: ScoreRules['order'], value: number, board = MAIN_BOARD): RecordResult {
      const boards = data.records[gameId] ?? {};
      const previousBest = boards[board]?.value ?? null;
      if (!Number.isFinite(value)) return { isRecord: false, best: previousBest ?? 0, previousBest };
      const isRecord = isBetter(value, previousBest, order);
      const entry = { value, at: now() };
      update({
        history: [{ ...entry, gameId, board }, ...data.history].slice(0, MAX_HISTORY),
        records: isRecord ? { ...data.records, [gameId]: { ...boards, [board]: entry } } : data.records,
      });
      return { isRecord, best: isRecord ? value : (previousBest ?? value), previousBest };
    },

    writeSave(gameId: string, save: unknown) {
      update({ saves: { ...data.saves, [gameId]: save } });
    },

    updateProfile(patch: Partial<PlayerProfile>) {
      const name = patch.name === undefined ? data.profile.name : cleanName(patch.name) || data.profile.name;
      update({ profile: { ...data.profile, ...patch, name } });
    },

    updateSettings(patch: Partial<PlayerSettings>) {
      update({ settings: { ...data.settings, ...patch } });
    },

    /** Sustituye todo, por ejemplo al traer el progreso de la cuenta. */
    replace(next: PlayerData) {
      update(next);
    },

    reset() {
      update(defaultPlayer());
    },
  };
}

export type PlayerStore = ReturnType<typeof createPlayerStore>;
