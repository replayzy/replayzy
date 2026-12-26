import { dayNumber, hash } from '@/platform/registry/daily';
import type { DailySave } from './progress';
import type { LevelSet } from './types';

/** El reto de hoy: la misma partida para todo el mundo, distinta en cada juego. */
export function dailyRun(slug: string, levels: LevelSet | undefined, now = new Date()) {
  const day = dayNumber(now);
  const seed = hash(`${slug}/${day}`) % 2 ** 31;
  return { day, seed, level: levels?.items[seed % levels.items.length]?.id ?? '' };
}

/** Apunta el resultado de hoy: se queda el mejor y la racha crece un día. */
export function recordDaily(previous: DailySave | null, day: number, value: number, mark: string, better: (a: number, b: number) => boolean): DailySave {
  if (previous?.day === day) return better(value, previous.value) ? { ...previous, value, mark } : previous;
  return { day, value, mark, streak: previous?.day === day - 1 ? previous.streak + 1 : 1 };
}

/** Días seguidos todavía vivos: hoy o ayer. */
export const liveStreak = (daily: DailySave | null, day: number) => (daily && daily.day >= day - 1 ? daily.streak : 0);
