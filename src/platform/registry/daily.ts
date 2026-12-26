const DAY = 86_400_000;

/** Número de día en la hora local de quien mira: el reto cambia a su medianoche. */
export const dayNumber = (now: Date) => Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / DAY);

export function hash(text: string) {
  let value = 2_166_136_261;
  for (const letter of text) value = Math.imul(value ^ letter.charCodeAt(0), 16_777_619);
  return value >>> 0;
}
