import type { ScoreRules } from '../registry/types';
import { isBetter } from '../registry/score';
import { readKitSave } from '@/game-kit/progress';
import type { PlayerData, ScoreRecord } from '../player/types';
import { DEFAULT_NAME } from '../player/schema';

const MAX_RECENTS = 12;
const MAX_HISTORY = 60;
type OrderOf = (gameId: string) => ScoreRules['order'];

const isDict = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

function mergeWith<T>(a: Record<string, T>, b: Record<string, T>, pick: (x: T, y: T, key: string) => T): Record<string, T> {
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = Object.hasOwn(out, key) ? pick(out[key] as T, value, key) : value;
  return out;
}

const highest = (a: number, b: number) => Math.max(a, b);

/** Más estrellas por nivel; en los datos propios del juego se conserva lo de este dispositivo. */
function mergeSave(local: unknown, remote: unknown) {
  const [a, b] = [readKitSave(local), readKitSave(remote)];
  const data = isDict(a.data) && isDict(b.data) ? { ...b.data, ...a.data } : (a.data ?? b.data);
  const daily = (a.daily?.day ?? -1) >= (b.daily?.day ?? -1) ? a.daily : b.daily;
  return { stars: mergeWith(a.stars, b.stars, highest), data, daily, awards: [...new Set([...a.awards, ...b.awards])] };
}

/** Une dos progresos de la misma persona sin perder récords, estrellas ni favoritos. */
export function mergePlayers(local: PlayerData, remote: PlayerData, orderOf: OrderOf): PlayerData {
  const best = (gameId: string) => (a: ScoreRecord, b: ScoreRecord) => (isBetter(b.value, a.value, orderOf(gameId)) ? b : a);
  const recents = [...local.recents, ...remote.recents].sort((a, b) => b.at - a.at);
  const history = [...local.history, ...remote.history].sort((a, b) => b.at - a.at);
  const historyKeys = history.map((item) => `${item.at}/${item.gameId}/${item.board}`);
  return {
    version: 1,
    profile: remote.profile.name === DEFAULT_NAME ? local.profile : remote.profile,
    favorites: [...new Set([...local.favorites, ...remote.favorites])],
    recents: recents.filter((item, i) => recents.findIndex((other) => other.gameId === item.gameId) === i).slice(0, MAX_RECENTS),
    plays: mergeWith(local.plays, remote.plays, highest),
    records: mergeWith(local.records, remote.records, (a, b, gameId) => mergeWith(a, b, best(gameId))),
    history: history.filter((_, i) => historyKeys.indexOf(historyKeys[i] ?? '') === i).slice(0, MAX_HISTORY),
    saves: mergeWith(local.saves, remote.saves, mergeSave),
    settings: local.settings,
  };
}
