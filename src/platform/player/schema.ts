import type { HistoryItem, PlayerData, ScoreRecord } from './types';
import { AVATARS } from './avatars';
import { DEFAULT_NAME, isDefaultName } from '@/i18n/lang';

export { DEFAULT_NAME };

export const NAME_MAX = 16;

export const defaultPlayer = (): PlayerData => ({
  version: 1,
  profile: { name: DEFAULT_NAME, avatar: AVATARS[0].id },
  favorites: [],
  recents: [],
  plays: {},
  records: {},
  history: [],
  saves: {},
  settings: { muted: false, calm: false, motion: 'system' },
});

/** Quita caracteres de control y espacios de más, y recorta. Puede devolver ''. */
export const cleanName = (value: string) =>
  value
    .replace(/[\p{C}<>]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NAME_MAX)
    .trim();

type Dict = Record<string, unknown>;
const isDict = (value: unknown): value is Dict => typeof value === 'object' && value !== null && !Array.isArray(value);
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** Copia solo las entradas válidas a un objeto sin claves peligrosas. */
function mapDict<T>(value: unknown, read: (item: unknown) => T | null): Record<string, T> {
  const out: Record<string, T> = {};
  if (!isDict(value)) return out;
  for (const [key, item] of Object.entries(value)) {
    const parsed = key === '__proto__' ? null : read(item);
    if (parsed !== null) out[key] = parsed;
  }
  return out;
}

const readRecord = (value: unknown): ScoreRecord | null =>
  isDict(value) && isNumber(value.value) && isNumber(value.at) ? { value: value.value, at: value.at } : null;

const readHistory = (value: unknown): HistoryItem | null => {
  const record = readRecord(value);
  return record && isDict(value) && typeof value.gameId === 'string' && typeof value.board === 'string'
    ? { ...record, gameId: value.gameId, board: value.board }
    : null;
};

/** Convierte datos de origen dudoso en un `PlayerData` válido, conservando lo aprovechable. */
export function parsePlayer(raw: unknown): PlayerData {
  const base = defaultPlayer();
  if (!isDict(raw)) return base;
  const profile = isDict(raw.profile) ? raw.profile : {};
  const settings = isDict(raw.settings) ? raw.settings : {};
  return {
    version: 1,
    profile: {
      name: (typeof profile.name === 'string' && !isDefaultName(profile.name) && cleanName(profile.name)) || base.profile.name,
      avatar: AVATARS.some((avatar) => avatar.id === profile.avatar) ? String(profile.avatar) : base.profile.avatar,
    },
    favorites: [...new Set(list(raw.favorites).filter((id): id is string => typeof id === 'string'))],
    recents: list(raw.recents).flatMap((item) =>
      isDict(item) && typeof item.gameId === 'string' && isNumber(item.at) ? [{ gameId: item.gameId, at: item.at }] : [],
    ),
    plays: mapDict(raw.plays, (item) => (isNumber(item) ? item : null)),
    records: mapDict(raw.records, (boards) => mapDict(boards, readRecord)),
    history: list(raw.history).flatMap((item) => readHistory(item) ?? []),
    saves: mapDict(raw.saves, (item) => item ?? null),
    settings: {
      muted: settings.muted === true,
      calm: settings.calm === true,
      motion: settings.motion === 'reduced' ? 'reduced' : 'system',
    },
  };
}
