import type { PartySettings } from '@/platform/multiplayer/protocol';
import type { LevelSet } from '../types';

/** Nivel de una ronda. Sin nivel fijo se va de menos a más, con algo de sorpresa. */
export function levelFor(levels: LevelSet | undefined, settings: Pick<PartySettings, 'level' | 'rounds'>, round: number, random = Math.random): string {
  if (!levels) return '';
  const { items } = levels;
  if (items.some(({ id }) => id === settings.level)) return settings.level;
  const band = items.length / settings.rounds;
  const at = Math.floor(band * (round - 1) + random() * band);
  return items[Math.min(items.length - 1, Math.max(0, at))]?.id ?? '';
}
