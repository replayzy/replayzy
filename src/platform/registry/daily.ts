import { useSyncExternalStore } from 'react';

const DAY = 86_400_000;

/** Número de día en la hora local de quien mira: el juego cambia a su medianoche. */
export const dayNumber = (now: Date) => Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / DAY);

export function hash(text: string) {
  let value = 2_166_136_261;
  for (const letter of text) value = Math.imul(value ^ letter.charCodeAt(0), 16_777_619);
  return value >>> 0;
}

/** El mismo para todo el mundo cada día, y no repite hasta haber pasado por todos. */
export function gameOfDay<T extends { id: string }>(games: readonly T[], day: number): T | undefined {
  const order = games.toSorted((a, b) => hash(a.id) - hash(b.id));
  return order[((day % order.length) + order.length) % order.length];
}

const never = () => () => {};

/** Día de hoy, o `null` en el HTML prerenderizado, que puede ser de otro día. */
export const useToday = () => useSyncExternalStore(never, () => dayNumber(new Date()), () => null);
