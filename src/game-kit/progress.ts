import { readBag } from './bag';
import type { BagSave } from './bag';
import type { LevelSet } from './types';

/** Lo que el kit guarda por juego: estrellas por nivel y los datos propios del juego. */
export interface KitSave {
  stars: Record<string, number>;
  data: unknown;
  /** Reto del día: el último jugado y los días seguidos. */
  daily: DailySave | null;
  awards: string[];
  bag: BagSave;
}

export interface DailySave {
  day: number;
  /** Mejor resultado de ese día, ya escrito para mostrarlo. */
  mark: string;
  value: number;
  streak: number;
}

const isDict = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

export function readKitSave(raw: unknown): KitSave {
  const stars: Record<string, number> = {};
  if (isDict(raw) && isDict(raw.stars)) {
    for (const [level, value] of Object.entries(raw.stars)) {
      if (typeof value === 'number' && value >= 0 && value <= 3) stars[level] = Math.floor(value);
    }
  }
  const { data, daily, awards, bag } = isDict(raw) ? raw : {};
  return {
    stars, data, bag: readBag(bag),
    daily: isDict(daily) && typeof daily.day === 'number' && typeof daily.value === 'number' && typeof daily.streak === 'number' && typeof daily.mark === 'string'
      ? { day: daily.day, value: daily.value, streak: daily.streak, mark: daily.mark } : null,
    awards: Array.isArray(awards) ? [...new Set(awards.filter((id): id is string => typeof id === 'string'))] : [],
  };
}

export const totalStars = (levels: LevelSet, save: KitSave) =>
  levels.items.reduce((sum, level) => sum + (save.stars[level.id] ?? 0), 0);

/** Un nivel está superado si tiene al menos una estrella. */
export function isUnlocked(levels: LevelSet, save: KitSave, index: number): boolean {
  if (levels.unlock === 'all' || index === 0) return true;
  const previous = levels.items[index - 1];
  return previous !== undefined && (save.stars[previous.id] ?? 0) > 0;
}

/** Por dónde seguir: el primer nivel abierto sin superar, o el último. */
export function suggestedLevel(levels: LevelSet, save: KitSave): string {
  const next = levels.items.find((level, index) => isUnlocked(levels, save, index) && !save.stars[level.id]);
  return (next ?? levels.items.at(-1))?.id ?? '';
}
