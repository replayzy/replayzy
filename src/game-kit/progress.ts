import type { LevelSet } from './types';

/** Lo que el kit guarda por juego: estrellas por nivel y los datos propios del juego. */
export interface KitSave {
  stars: Record<string, number>;
  data: unknown;
}

const isDict = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

export function readKitSave(raw: unknown): KitSave {
  const stars: Record<string, number> = {};
  if (isDict(raw) && isDict(raw.stars)) {
    for (const [level, value] of Object.entries(raw.stars)) {
      if (typeof value === 'number' && value >= 0 && value <= 3) stars[level] = Math.floor(value);
    }
  }
  return { stars, data: isDict(raw) ? raw.data : undefined };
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
